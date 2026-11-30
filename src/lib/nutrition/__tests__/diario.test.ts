import { describe, expect, it } from "vitest";
import {
  compararConObjetivo,
  comidaPorHora,
  gramosDe,
  leerCantidad,
  resumenPorDias,
  sumarDias,
  sumarValores,
  ultimosDias,
  valoresDeCantidad,
  hoyEnEspana,
  horaEnEspana,
} from "../diario";
import { ALIMENTOS_BASE, alimentoBase, buscarAlimentos } from "@/lib/alimentos/base";

describe("cantidad de un alimento", () => {
  it("150 g de arroz blanco cocido", () => {
    // Por 100 g: 130 kcal, 2,7 P, 28 C, 0,3 G, 0,4 fibra. Factor 1,5:
    // 195 kcal, 4,05 → 4,1 P (redondeo a 1 decimal), 42 C, 0,45 → 0,5 G, 0,6 fibra
    const arroz = alimentoBase("base:arroz-blanco-cocido")!;
    expect(valoresDeCantidad(arroz, 150)).toEqual({ kcal: 195, proteina_g: 4.1, carbohidratos_g: 42, grasa_g: 0.5, fibra_g: 0.6 });
  });

  it("2 puñados de almendras (30 g cada uno) = 60 g", () => {
    // 2 × 30 = 60 g. Por 100 g: 590 kcal, 21 P, 9,6 C, 50 G, 12,5 fibra. Factor 0,6:
    // 354 kcal, 12,6 P, 5,76 → 5,8 C, 30 G, 7,5 fibra
    const almendras = alimentoBase("base:almendras")!;
    const punado = almendras.medidas.find((m) => m.nombre === "puñado")!;
    const g = gramosDe(2, punado.gramos);
    expect(g).toBe(60);
    expect(valoresDeCantidad(almendras, g)).toEqual({ kcal: 354, proteina_g: 12.6, carbohidratos_g: 5.8, grasa_g: 30, fibra_g: 7.5 });
  });

  it("en gramos directamente, la cantidad son los gramos", () => {
    expect(gramosDe(125, null)).toBe(125);
    // Medio huevo M: 0,5 × 50 = 25 g
    expect(gramosDe(0.5, 50)).toBe(25);
  });

  it("lee cantidades con coma o punto y rechaza las no válidas", () => {
    expect(leerCantidad("1,5")).toBe(1.5);
    expect(leerCantidad(" 120 ")).toBe(120);
    expect(leerCantidad("0")).toBeNull();
    expect(leerCantidad("-3")).toBeNull();
    expect(leerCantidad("abc")).toBeNull();
    expect(leerCantidad("")).toBeNull();
  });
});

describe("totales del día y comparación con el objetivo", () => {
  // Día de ejemplo hecho a mano:
  //   desayuno: 60 g avena (223,2 kcal; 8,1 P; 35,4 C; 4,2 G; 6 fibra)
  //             250 ml leche semi (115 kcal; 8 P; 12 C; 4 G; 0 fibra)
  //   comida:   150 g pechuga a la plancha (240 kcal; 46,5 P; 0 C; 5,4 G; 0 fibra)
  //             200 g arroz cocido (260 kcal; 5,4 P; 56 C; 0,6 G; 0,8 fibra)
  //             10 g aceite de oliva (89,9 kcal; 0 P; 0 C; 10 G; 0 fibra)
  // Total: 928,1 kcal; 68 P; 103,4 C; 24,2 G; 6,8 fibra
  const comido = [
    valoresDeCantidad(alimentoBase("base:avena")!, 60),
    valoresDeCantidad(alimentoBase("base:leche-semi")!, 250),
    valoresDeCantidad(alimentoBase("base:pollo-pechuga-plancha")!, 150),
    valoresDeCantidad(alimentoBase("base:arroz-blanco-cocido")!, 200),
    valoresDeCantidad(alimentoBase("base:aceite-oliva")!, 10),
  ];

  it("suma lo comido", () => {
    expect(sumarValores(comido)).toEqual({ kcal: 928.1, proteina_g: 68, carbohidratos_g: 103.4, grasa_g: 24.2, fibra_g: 6.8 });
  });

  it("marca verde lo que cuadra (±10 %) y ámbar lo que se desvía", () => {
    const total = { kcal: 2060, proteina_g: 150, carbohidratos_g: 240, grasa_g: 70, fibra_g: 35 };
    const objetivo = { kcal: 2000, proteina_g: 150, carbohidratos_g: 200, grasa_g: 80, fibra_g: 30 };
    const filas = compararConObjetivo(total, objetivo);
    const por = Object.fromEntries(filas.map((f) => [f.clave, f]));
    // 2060 / 2000 = 103 % → dentro de ±10 % → ok
    expect(por.kcal).toMatchObject({ estado: "ok", pct: 103, diferencia: 60 });
    // 150 / 150 = 100 %
    expect(por.proteina_g.estado).toBe("ok");
    // 240 / 200 = 120 % → se pasa
    expect(por.carbohidratos_g).toMatchObject({ estado: "pasado", pct: 120, diferencia: 40 });
    // 70 / 80 = 87,5 % → por debajo del 90 % → falta
    expect(por.grasa_g).toMatchObject({ estado: "falta", pct: 88, diferencia: -10 });
    // 35 / 30 = 117 %, pero más fibra no es problema → ok
    expect(por.fibra_g.estado).toBe("ok");
  });

  it("los límites del ±10 % cuentan como ok", () => {
    const objetivo = { kcal: 2000, proteina_g: 100, carbohidratos_g: 100, grasa_g: 100, fibra_g: 30 };
    // 1800 = 90 % justo; 2200 = 110 % justo
    expect(compararConObjetivo({ ...objetivo, kcal: 1800 }, objetivo)[0].estado).toBe("ok");
    expect(compararConObjetivo({ ...objetivo, kcal: 2200 }, objetivo)[0].estado).toBe("ok");
    expect(compararConObjetivo({ ...objetivo, kcal: 1799 }, objetivo)[0].estado).toBe("falta");
    expect(compararConObjetivo({ ...objetivo, kcal: 2201 }, objetivo)[0].estado).toBe("pasado");
  });
});

describe("resumen de varios días (vista del entrenador)", () => {
  it("agrupa por fecha y compara con el objetivo de su tipo de día", () => {
    const objetivos = {
      entreno: { kcal: 2200, proteina_g: 150, carbohidratos_g: 250, grasa_g: 70, fibra_g: 30 },
      descanso: { kcal: 1800, proteina_g: 150, carbohidratos_g: 150, grasa_g: 70, fibra_g: 30 },
    };
    const comidas = [
      { fecha: "2026-11-30", kcal: 1000, proteina_g: 70, carbohidratos_g: 100, grasa_g: 30, fibra_g: 10 },
      { fecha: "2026-11-30", kcal: 1100, proteina_g: 70, carbohidratos_g: 120, grasa_g: 35, fibra_g: 12 },
      { fecha: "2026-11-29", kcal: 1980, proteina_g: 140, carbohidratos_g: 160, grasa_g: 75, fibra_g: 25 },
    ];
    const r = resumenPorDias(["2026-11-30", "2026-11-29", "2026-11-28"], comidas, { "2026-11-29": "descanso" }, objetivos, "entreno");
    // 30/11: sin tipo apuntado → entreno por defecto. 2100 / 2200 = 95,45 % → 95
    expect(r[0]).toMatchObject({ tipoDia: "entreno", registros: 2, pctKcal: 95 });
    expect(r[0].total.kcal).toBe(2100);
    // 29/11: descanso. 1980 / 1800 = 110 %
    expect(r[1]).toMatchObject({ tipoDia: "descanso", registros: 1, pctKcal: 110 });
    // 28/11: sin registros → sin %
    expect(r[2]).toMatchObject({ registros: 0, pctKcal: null });
  });

  it("fechas: últimos días y sumar días (cambio de mes y de año)", () => {
    expect(ultimosDias("2026-12-02", 4)).toEqual(["2026-12-02", "2026-12-01", "2026-11-30", "2026-11-29"]);
    expect(sumarDias("2026-12-31", 1)).toBe("2027-01-01");
    expect(sumarDias("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("propone la comida según la hora", () => {
    expect(comidaPorHora(8)).toBe("desayuno");
    expect(comidaPorHora(14)).toBe("comida");
    expect(comidaPorHora(18)).toBe("merienda");
    expect(comidaPorHora(21)).toBe("cena");
  });
});

describe("base de alimentos", () => {
  it("no hay referencias repetidas", () => {
    const refs = ALIMENTOS_BASE.map((x) => x.ref);
    expect(new Set(refs).size).toBe(refs.length);
  });

  it("las kcal cuadran con los macros (control de erratas)", () => {
    // kcal ≈ 4 × proteína + 4 × carbohidratos + 9 × grasa + 2 × fibra + 7 × alcohol.
    // Se admite un 15 % (o 10 kcal) de margen: las tablas usan factores algo distintos.
    const malos = ALIMENTOS_BASE.filter((x) => {
      const calc = 4 * x.proteina_g + 4 * x.carbohidratos_g + 9 * x.grasa_g + 2 * x.fibra_g + 7 * (x.alcohol_g ?? 0);
      return Math.abs(calc - x.kcal) > Math.max(10, x.kcal * 0.15);
    }).map((x) => x.nombre);
    expect(malos).toEqual([]);
  });

  it("los macros nunca suman más de 100 g por cada 100 g", () => {
    const malos = ALIMENTOS_BASE.filter((x) => x.proteina_g + x.carbohidratos_g + x.grasa_g + x.fibra_g > 100.5).map((x) => x.nombre);
    expect(malos).toEqual([]);
  });

  it("todas las medidas caseras tienen gramos positivos", () => {
    for (const x of ALIMENTOS_BASE) for (const m of x.medidas) expect(m.gramos).toBeGreaterThan(0);
  });

  it("busca sin tildes y con varias palabras", () => {
    expect(buscarAlimentos(ALIMENTOS_BASE, "platano")[0].nombre).toBe("Plátano");
    const r = buscarAlimentos(ALIMENTOS_BASE, "pollo plancha").map((x) => x.ref);
    expect(r).toEqual(["base:pollo-pechuga-plancha"]);
    expect(buscarAlimentos(ALIMENTOS_BASE, "  ")).toEqual([]);
  });
});

describe("fecha y hora en España", () => {
  it("a las 23:30 UTC del 30/11 en Madrid ya es 1/12 a las 0 h", () => {
    // Noviembre: Madrid = UTC + 1
    const t = new Date("2026-11-30T23:30:00Z");
    expect(hoyEnEspana(t)).toBe("2026-12-01");
    expect(horaEnEspana(t)).toBe(0);
  });
});
