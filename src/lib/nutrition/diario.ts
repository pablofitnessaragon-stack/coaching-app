/**
 * Diario de comidas: cálculos sin dependencias de pantalla.
 *
 * - Cuánto aporta una cantidad de un alimento (regla de tres sobre 100 g).
 * - Totales del día.
 * - Comparación con el objetivo del día (verde si cuadra, ámbar si se desvía).
 */
import type { TipoDia } from "./tipos";

export interface Valores {
  kcal: number;
  proteina_g: number;
  carbohidratos_g: number;
  grasa_g: number;
  fibra_g: number;
}

export const CERO: Valores = { kcal: 0, proteina_g: 0, carbohidratos_g: 0, grasa_g: 0, fibra_g: 0 };

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Lo que aportan `gramos` de un alimento con valores `por100` (por 100 g). */
export function valoresDeCantidad(por100: Valores, gramos: number): Valores {
  const f = gramos / 100;
  return {
    kcal: r1(por100.kcal * f),
    proteina_g: r1(por100.proteina_g * f),
    carbohidratos_g: r1(por100.carbohidratos_g * f),
    grasa_g: r1(por100.grasa_g * f),
    fibra_g: r1(por100.fibra_g * f),
  };
}

/** Suma de una lista de valores (p. ej. todo lo comido en un día). */
export function sumarValores(lista: Valores[]): Valores {
  const t = lista.reduce(
    (acc, v) => ({
      kcal: acc.kcal + v.kcal,
      proteina_g: acc.proteina_g + v.proteina_g,
      carbohidratos_g: acc.carbohidratos_g + v.carbohidratos_g,
      grasa_g: acc.grasa_g + v.grasa_g,
      fibra_g: acc.fibra_g + v.fibra_g,
    }),
    CERO,
  );
  return {
    kcal: r1(t.kcal),
    proteina_g: r1(t.proteina_g),
    carbohidratos_g: r1(t.carbohidratos_g),
    grasa_g: r1(t.grasa_g),
    fibra_g: r1(t.fibra_g),
  };
}

/** Convierte "1,5" o "1.5" en número (null si no es válido o no es positivo). */
export function leerCantidad(texto: string | null | undefined): number | null {
  if (texto == null) return null;
  const n = Number(String(texto).trim().replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * Gramos a partir de lo que apunta el cliente: directamente en gramos, o
 * "cantidad × medida casera" (p. ej. 2 puñados de 30 g = 60 g).
 */
export function gramosDe(cantidad: number, gramosPorMedida: number | null): number {
  return r1(gramosPorMedida == null ? cantidad : cantidad * gramosPorMedida);
}

export type EstadoMacro = "ok" | "falta" | "pasado";

export interface FilaComparacion {
  clave: keyof Valores;
  nombre: string;
  unidad: string;
  consumido: number;
  objetivo: number;
  /** % del objetivo alcanzado */
  pct: number;
  /** consumido − objetivo (negativo = falta) */
  diferencia: number;
  estado: EstadoMacro;
}

/** Margen para considerar que un valor "cuadra" con el objetivo (±10 %). */
export const TOLERANCIA = 0.1;

const NOMBRES: { clave: keyof Valores; nombre: string; unidad: string }[] = [
  { clave: "kcal", nombre: "Calorías", unidad: "kcal" },
  { clave: "proteina_g", nombre: "Proteína", unidad: "g" },
  { clave: "carbohidratos_g", nombre: "Carbohidratos", unidad: "g" },
  { clave: "grasa_g", nombre: "Grasa", unidad: "g" },
  { clave: "fibra_g", nombre: "Fibra", unidad: "g" },
];

/**
 * Compara lo comido con el objetivo del día.
 * - "ok" (verde): dentro de ±10 % del objetivo. En fibra, también si se pasa
 *   (más fibra no es un problema).
 * - "falta" / "pasado" (ámbar): fuera de ese margen.
 */
export function compararConObjetivo(consumido: Valores, objetivo: Valores, tolerancia = TOLERANCIA): FilaComparacion[] {
  return NOMBRES.map(({ clave, nombre, unidad }) => {
    const c = consumido[clave];
    const o = objetivo[clave];
    const pct = o > 0 ? (c / o) * 100 : 0;
    const diferencia = r1(c - o);
    let estado: EstadoMacro;
    if (o <= 0) estado = "ok";
    else if (c < o * (1 - tolerancia)) estado = "falta";
    else if (c > o * (1 + tolerancia) && clave !== "fibra_g") estado = "pasado";
    else estado = "ok";
    return { clave, nombre, unidad, consumido: c, objetivo: o, pct: Math.round(pct), diferencia, estado };
  });
}

export interface ResumenDia {
  fecha: string;
  tipoDia: TipoDia | null;
  registros: number;
  total: Valores;
  objetivo: Valores | null;
  /** % de las kcal objetivo */
  pctKcal: number | null;
}

/**
 * Resumen por día para la vista del entrenador (últimos días). Agrupa lo
 * comido por fecha y lo compara con el objetivo del tipo de día de ese día.
 */
export function resumenPorDias(
  fechas: string[],
  comidas: (Valores & { fecha: string })[],
  tiposDia: Record<string, TipoDia>,
  objetivos: Partial<Record<TipoDia, Valores>>,
  tipoPorDefecto: TipoDia | null,
): ResumenDia[] {
  return fechas.map((fecha) => {
    const delDia = comidas.filter((c) => c.fecha === fecha);
    const total = sumarValores(delDia);
    const tipoDia = tiposDia[fecha] ?? tipoPorDefecto;
    const objetivo = tipoDia ? objetivos[tipoDia] ?? null : null;
    return {
      fecha,
      tipoDia,
      registros: delDia.length,
      total,
      objetivo,
      pctKcal: objetivo && objetivo.kcal > 0 && delDia.length > 0 ? Math.round((total.kcal / objetivo.kcal) * 100) : null,
    };
  });
}

/** Fechas ISO (AAAA-MM-DD) de los `n` días que acaban en `hasta`, del más reciente al más antiguo. */
export function ultimosDias(hasta: string, n: number): string[] {
  const [y, m, d] = hasta.split("-").map(Number);
  return Array.from({ length: n }, (_, i) => {
    const f = new Date(Date.UTC(y, m - 1, d - i));
    return f.toISOString().slice(0, 10);
  });
}

/** Suma (o resta) días a una fecha ISO. */
export function sumarDias(fecha: string, dias: number): string {
  const [y, m, d] = fecha.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + dias)).toISOString().slice(0, 10);
}

export const COMIDAS = ["desayuno", "media_manana", "comida", "merienda", "cena", "otros"] as const;
export type Comida = (typeof COMIDAS)[number];

export const NOMBRE_COMIDA: Record<Comida, string> = {
  desayuno: "Desayuno",
  media_manana: "Media mañana",
  comida: "Comida",
  merienda: "Merienda",
  cena: "Cena",
  otros: "Otros / picoteo",
};

/** Comida que toca según la hora (para proponerla por defecto). */
export function comidaPorHora(hora: number): Comida {
  if (hora < 11) return "desayuno";
  if (hora < 13) return "media_manana";
  if (hora < 17) return "comida";
  if (hora < 20) return "merienda";
  return "cena";
}

/** Fecha de hoy (AAAA-MM-DD) en España, aunque el servidor esté en otra zona horaria. */
export function hoyEnEspana(ahora = new Date()): string {
  return ahora.toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" });
}

/** Hora actual (0-23) en España. */
export function horaEnEspana(ahora = new Date()): number {
  return Number(ahora.toLocaleString("en-GB", { timeZone: "Europe/Madrid", hour: "2-digit", hour12: false }));
}
