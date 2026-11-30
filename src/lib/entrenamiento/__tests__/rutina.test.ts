import { describe, expect, it } from "vitest";
import {
  PLANTILLAS_EJEMPLO,
  diasDeSemana,
  duracionEstimadaMin,
  esFechaIso,
  esquemaSesion,
  lunesDe,
  resumenSesion,
  seriesPorGrupo,
  sumarDias,
  textoBloque,
  textoDescanso,
  tipoSesion,
  type Bloque,
} from "../rutina";
import { EJERCICIOS_BASE } from "../biblioteca-datos";
import { bibliotecaCompleta, buscarEjercicios, indiceEjercicios, youtubeIncrustado } from "../biblioteca";

const sentadilla: Bloque = {
  tipo: "fuerza", ejercicio: "sentadilla-con-barra", nombre: "Sentadilla con barra",
  series: 4, reps: "6-8", carga: "100 kg", descanso_s: 180, notas: "", superserie: "",
};
const curl: Bloque = {
  tipo: "fuerza", ejercicio: "curl-femoral-tumbado", nombre: "Curl femoral tumbado",
  series: 3, reps: "12", carga: "", descanso_s: null, notas: "", superserie: "",
};
const bici: Bloque = {
  tipo: "cardio", modalidad: "bici", nombre: "Bici", minutos: 20, distancia_km: 8.5, zona: 2, detalle: "", notas: "",
};

describe("duración estimada", () => {
  it("fuerza: series × (40 s + descanso), cardio: sus minutos", () => {
    // Sentadilla: 4 × (40 + 180) = 880 s
    // Curl sin descanso → 90 s por defecto: 3 × (40 + 90) = 390 s
    // Bici: 20 min = 1200 s
    // Total 2470 s = 41,2 min → redondeado a 5 = 40 min
    expect(duracionEstimadaMin([sentadilla, curl, bici])).toBe(40);
  });
  it("sesión vacía = 0", () => expect(duracionEstimadaMin([])).toBe(0));
});

describe("resumen de la sesión", () => {
  it("cuenta ejercicios, series y cardio", () => {
    // 2 ejercicios de fuerza, 4 + 3 = 7 series, 20 min y 8,5 km de bici
    expect(resumenSesion([sentadilla, curl, bici])).toEqual({
      ejercicios: 2, series: 7, minutosCardio: 20, kmCardio: 8.5, duracionMin: 40,
    });
  });
  it("tipo según el contenido", () => {
    expect(tipoSesion([sentadilla])).toBe("fuerza");
    expect(tipoSesion([bici])).toBe("cardio");
    expect(tipoSesion([sentadilla, bici])).toBe("mixto");
  });
  it("series por grupo muscular en la semana", () => {
    const indice = indiceEjercicios();
    const grupo = (id: string) => indice.get(id)?.grupo;
    // Lunes: sentadilla 4 (cuádriceps) + curl 3 (femoral); jueves: sentadilla 4 → cuádriceps 8, femoral 3
    expect(seriesPorGrupo([[sentadilla, curl, bici], [sentadilla]], grupo)).toEqual({ cuadriceps: 8, femoral: 3 });
  });
});

describe("textos", () => {
  it("bloque de fuerza", () => expect(textoBloque(sentadilla)).toBe("4 × 6-8 · 100 kg · descanso 3 min"));
  it("bloque de cardio con decimales en español", () => expect(textoBloque(bici)).toBe("20 min · 8,5 km · Zona 2"));
  it("descansos", () => {
    expect(textoDescanso(45)).toBe("45 s");
    expect(textoDescanso(90)).toBe("1:30 min");
    expect(textoDescanso(120)).toBe("2 min");
  });
});

describe("fechas de la semana", () => {
  it("lunes de la semana", () => {
    // 30/11/2026 es lunes; 06/12/2026 es domingo de esa misma semana
    expect(lunesDe("2026-11-30")).toBe("2026-11-30");
    expect(lunesDe("2026-12-06")).toBe("2026-11-30");
    expect(lunesDe("2026-12-02")).toBe("2026-11-30");
  });
  it("los 7 días, cruzando de mes", () =>
    expect(diasDeSemana("2026-12-03")).toEqual([
      "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06",
    ]));
  it("sumar días y cambio de año", () => {
    expect(sumarDias("2026-12-28", 7)).toBe("2027-01-04");
    expect(sumarDias("2026-03-30", -7)).toBe("2026-03-23");
  });
  it("valida fechas", () => {
    expect(esFechaIso("2026-02-28")).toBe(true);
    expect(esFechaIso("2026-02-30")).toBe(false);
    expect(esFechaIso("30/11/2026")).toBe(false);
  });
});

describe("validación de una sesión", () => {
  it("acepta números con coma y vacíos", () => {
    const r = esquemaSesion.parse({
      titulo: "Cardio",
      ejercicios: [{ tipo: "cardio", modalidad: "correr", nombre: "Correr", minutos: "30", distancia_km: "5,5", zona: "", detalle: "" }],
    });
    expect(r.ejercicios[0]).toMatchObject({ minutos: 30, distancia_km: 5.5, zona: null, notas: "" });
  });
  it("rechaza sesión vacía o series a 0", () => {
    expect(esquemaSesion.safeParse({ titulo: "Nada", ejercicios: [] }).success).toBe(false);
    expect(esquemaSesion.safeParse({ titulo: "Mal", ejercicios: [{ ...sentadilla, series: 0 }] }).success).toBe(false);
  });
  it("las plantillas de ejemplo son válidas y usan ejercicios que existen", () => {
    const indice = indiceEjercicios();
    for (const p of PLANTILLAS_EJEMPLO) {
      expect(esquemaSesion.safeParse(p).success).toBe(true);
      for (const b of p.ejercicios) if (b.tipo === "fuerza") expect(indice.has(b.ejercicio), b.ejercicio).toBe(true);
    }
  });
});

describe("biblioteca", () => {
  it("ids únicos y todos con 3 pasos", () => {
    expect(new Set(EJERCICIOS_BASE.map((e) => e.id)).size).toBe(EJERCICIOS_BASE.length);
    for (const e of EJERCICIOS_BASE) expect(e.pasos.length, e.id).toBeGreaterThanOrEqual(3);
  });
  it("busca sin tildes y por varias palabras", () => {
    const todo = bibliotecaCompleta();
    expect(buscarEjercicios(todo, "press manc").map((e) => e.id)).toContain("press-de-banca-con-mancuernas");
    expect(buscarEjercicios(todo, "triceps polea").length).toBeGreaterThan(2);
    expect(buscarEjercicios(todo, "", "gemelo").every((e) => e.grupo === "gemelo")).toBe(true);
  });
  it("los propios van primero y con prefijo", () => {
    const todo = bibliotecaCompleta([{ id: "abc", nombre: "Mi ejercicio", grupo: "pecho", equipo: "otro", pasos: [], video_url: null }]);
    expect(todo[0]).toMatchObject({ id: "p:abc", propio: true, imagenes: null });
  });
  it("enlaces de YouTube", () => {
    expect(youtubeIncrustado("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(youtubeIncrustado("https://youtu.be/dQw4w9WgXcQ?t=3")).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(youtubeIncrustado("https://vimeo.com/1")).toBeNull();
  });
});
