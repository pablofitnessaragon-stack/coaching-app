/**
 * Entrenamientos: qué lleva cada sesión (fuerza y cardio), validación,
 * resúmenes y cálculo de fechas de la semana. Sin nada de pantallas, para
 * poder probarlo con tests.
 *
 * Una sesión es una lista ordenada de "bloques":
 *   * fuerza: un ejercicio con series × repeticiones, carga y descanso.
 *   * cardio: una actividad (correr, bici...) con minutos, distancia y zona.
 * Se guarda tal cual (JSON) en entrenamientos.ejercicios y en
 * plantillas_entrenamiento.ejercicios.
 */
import { z } from "zod";

// ---------- Cardio ----------
export const MODALIDADES_CARDIO = {
  correr: { texto: "Correr", imagen: "correr-en-cinta" },
  caminar: { texto: "Caminar / cinta inclinada", imagen: "caminar-en-cinta-con-inclinacion" },
  bici: { texto: "Bici", imagen: "bici-estatica" },
  eliptica: { texto: "Elíptica", imagen: "eliptica" },
  remo: { texto: "Remo", imagen: "remo-ergometro" },
  escaladora: { texto: "Escaladora", imagen: "escaladora-escaleras" },
  comba: { texto: "Comba", imagen: "saltar-a-la-comba" },
  natacion: { texto: "Natación", imagen: null },
  hiit: { texto: "HIIT / intervalos", imagen: null },
  otro: { texto: "Otro", imagen: null },
} as const;
export type ModalidadCardio = keyof typeof MODALIDADES_CARDIO;

/** Zonas de intensidad (porcentaje aproximado de la frecuencia cardiaca máxima). */
export const ZONAS = {
  1: { texto: "Zona 1 · Muy suave", detalle: "50-60 % FC máx. Recuperación, paseo." },
  2: { texto: "Zona 2 · Suave", detalle: "60-70 % FC máx. Puedes hablar con frases completas." },
  3: { texto: "Zona 3 · Moderada", detalle: "70-80 % FC máx. Hablar cuesta un poco." },
  4: { texto: "Zona 4 · Fuerte", detalle: "80-90 % FC máx. Solo palabras sueltas." },
  5: { texto: "Zona 5 · Máxima", detalle: "90-100 % FC máx. Esfuerzos cortos, sin hablar." },
} as const;

/** Fotos de la biblioteca para cada tipo de cardio (si las hay). */
export function fotosCardio(m: ModalidadCardio): [string, string] | null {
  const id = MODALIDADES_CARDIO[m].imagen;
  return id ? [`/ejercicios/${id}/0.jpg`, `/ejercicios/${id}/1.jpg`] : null;
}

// ---------- Esquema de los bloques ----------
const textoCorto = (max: number) => z.string().trim().max(max).default("");
const numeroONull = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === "" || v == null ? null : typeof v === "string" ? Number(v.replace(",", ".")) : v),
    z.number().min(min).max(max).nullable(),
  );

export const esquemaFuerza = z.object({
  tipo: z.literal("fuerza"),
  /** id de la biblioteca o "p:<uuid>" si es un ejercicio propio */
  ejercicio: z.string().min(1),
  /** copia del nombre, por si el ejercicio se borra o renombra */
  nombre: z.string().trim().min(1).max(120),
  series: z.coerce.number().int().min(1, "Mínimo 1 serie").max(20),
  /** texto libre: "10", "8-12", "al fallo", "30 s" */
  reps: textoCorto(30),
  /** texto libre: "60 kg", "RPE 8", "70 %"… */
  carga: textoCorto(30),
  descanso_s: numeroONull(0, 900),
  notas: textoCorto(300),
  /** misma letra = superserie (se hacen seguidos) */
  superserie: textoCorto(2),
});

export const esquemaCardio = z.object({
  tipo: z.literal("cardio"),
  modalidad: z.enum(Object.keys(MODALIDADES_CARDIO) as [ModalidadCardio, ...ModalidadCardio[]]),
  nombre: z.string().trim().min(1).max(120),
  minutos: numeroONull(0, 600),
  distancia_km: numeroONull(0, 500),
  zona: z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().int().min(1).max(5).nullable()),
  /** ritmo, pulsaciones, inclinación, intervalos… */
  detalle: textoCorto(200),
  notas: textoCorto(300),
});

export const esquemaBloque = z.discriminatedUnion("tipo", [esquemaFuerza, esquemaCardio]);
export type BloqueFuerza = z.infer<typeof esquemaFuerza>;
export type BloqueCardio = z.infer<typeof esquemaCardio>;
export type Bloque = z.infer<typeof esquemaBloque>;

export const esquemaSesion = z.object({
  titulo: z.string().trim().min(2, "Ponle un nombre (p. ej. «Pierna A»)").max(80),
  notas: textoCorto(1000),
  ejercicios: z.array(esquemaBloque).min(1, "Añade al menos un ejercicio o un bloque de cardio").max(40),
});
export type Sesion = z.infer<typeof esquemaSesion>;

export type TipoSesion = "fuerza" | "cardio" | "mixto";
export const NOMBRE_TIPO: Record<TipoSesion, string> = { fuerza: "Fuerza", cardio: "Cardio", mixto: "Fuerza + cardio" };

/** Tipo de la sesión según lo que lleva dentro. */
export function tipoSesion(bloques: Bloque[]): TipoSesion {
  const f = bloques.some((b) => b.tipo === "fuerza");
  const c = bloques.some((b) => b.tipo === "cardio");
  return f && c ? "mixto" : c ? "cardio" : "fuerza";
}

// ---------- Resúmenes ----------
/** Segundos que se tarda en hacer una serie (media de trabajo, sin descanso). */
export const SEGUNDOS_POR_SERIE = 40;
/** Descanso que se supone si el entrenador no pone ninguno. */
export const DESCANSO_POR_DEFECTO_S = 90;

/**
 * Duración aproximada en minutos, redondeada a 5.
 * Fuerza: series × (40 s de trabajo + descanso). Cardio: sus minutos.
 */
export function duracionEstimadaMin(bloques: Bloque[]): number {
  let segundos = 0;
  for (const b of bloques) {
    if (b.tipo === "fuerza") segundos += b.series * (SEGUNDOS_POR_SERIE + (b.descanso_s ?? DESCANSO_POR_DEFECTO_S));
    else segundos += (b.minutos ?? 0) * 60;
  }
  return Math.round(segundos / 60 / 5) * 5;
}

/** Series totales y minutos de cardio: lo que se ve en la tarjeta del día. */
export function resumenSesion(bloques: Bloque[]) {
  const fuerza = bloques.filter((b): b is BloqueFuerza => b.tipo === "fuerza");
  const cardio = bloques.filter((b): b is BloqueCardio => b.tipo === "cardio");
  return {
    ejercicios: fuerza.length,
    series: fuerza.reduce((s, b) => s + b.series, 0),
    minutosCardio: cardio.reduce((s, b) => s + (b.minutos ?? 0), 0),
    kmCardio: cardio.reduce((s, b) => s + (b.distancia_km ?? 0), 0),
    duracionMin: duracionEstimadaMin(bloques),
  };
}

/** Series por grupo muscular en una lista de sesiones (volumen semanal). */
export function seriesPorGrupo(sesiones: Bloque[][], grupoDe: (ejercicioId: string) => string | undefined) {
  const r: Record<string, number> = {};
  for (const bloques of sesiones)
    for (const b of bloques)
      if (b.tipo === "fuerza") {
        const g = grupoDe(b.ejercicio) ?? "otro";
        r[g] = (r[g] ?? 0) + b.series;
      }
  return r;
}

/** Texto corto de un bloque: "4 × 8-10 · 60 kg · 90 s" o "30 min · 5 km · Zona 2". */
export function textoBloque(b: Bloque): string {
  if (b.tipo === "fuerza") {
    const partes = [`${b.series} × ${b.reps || "—"}`];
    if (b.carga) partes.push(b.carga);
    if (b.descanso_s != null) partes.push(`descanso ${textoDescanso(b.descanso_s)}`);
    return partes.join(" · ");
  }
  const partes: string[] = [];
  if (b.minutos != null) partes.push(`${fmt(b.minutos)} min`);
  if (b.distancia_km != null) partes.push(`${fmt(b.distancia_km)} km`);
  if (b.zona != null) partes.push(`Zona ${b.zona}`);
  if (b.detalle) partes.push(b.detalle);
  return partes.join(" · ") || "Cardio";
}

const fmt = (n: number) => n.toLocaleString("es-ES", { maximumFractionDigits: 1 });

/** 90 → "1:30 min", 45 → "45 s", 120 → "2 min". */
export function textoDescanso(s: number): string {
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r ? `${m}:${String(r).padStart(2, "0")} min` : `${m} min`;
}

// ---------- Fechas (siempre en formato AAAA-MM-DD) ----------
const aFecha = (iso: string) => new Date(iso + "T00:00:00Z");
const aIso = (d: Date) => d.toISOString().slice(0, 10);

export function sumarDias(iso: string, dias: number): string {
  const d = aFecha(iso);
  d.setUTCDate(d.getUTCDate() + dias);
  return aIso(d);
}

/** El lunes de la semana de esa fecha. */
export function lunesDe(iso: string): string {
  const dia = aFecha(iso).getUTCDay(); // 0 = domingo
  return sumarDias(iso, dia === 0 ? -6 : 1 - dia);
}

/** Los 7 días (lunes a domingo) de la semana de esa fecha. */
export function diasDeSemana(iso: string): string[] {
  const l = lunesDe(iso);
  return Array.from({ length: 7 }, (_, i) => sumarDias(l, i));
}

export const esFechaIso = (s: unknown): s is string =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(aFecha(s).getTime()) && aIso(aFecha(s)) === s;

export const DIAS_CORTOS = ["L", "M", "X", "J", "V", "S", "D"];
export const DIAS_LARGOS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

// ---------- Plantillas de ejemplo ----------
const f = (ejercicio: string, nombre: string, series: number, reps: string, descanso_s: number, carga = "", notas = ""): BloqueFuerza => ({
  tipo: "fuerza", ejercicio, nombre, series, reps, carga, descanso_s, notas, superserie: "",
});
const c = (modalidad: ModalidadCardio, nombre: string, minutos: number, zona: number | null, detalle = ""): BloqueCardio => ({
  tipo: "cardio", modalidad, nombre, minutos, distancia_km: null, zona, detalle, notas: "",
});

/** Para empezar con algo: el entrenador las puede cargar y cambiar a su gusto. */
export const PLANTILLAS_EJEMPLO: Sesion[] = [
  {
    titulo: "Torso A",
    notas: "Calienta 5-10 min y haz 2 series de aproximación en el primer ejercicio.",
    ejercicios: [
      f("press-de-banca-con-barra", "Press de banca con barra", 4, "6-8", 150, "RPE 8"),
      f("remo-con-barra", "Remo con barra", 4, "8-10", 120, "RPE 8"),
      f("press-inclinado-con-mancuernas", "Press inclinado con mancuernas", 3, "10-12", 90),
      f("jalon-al-pecho-agarre-abierto", "Jalón al pecho agarre abierto", 3, "10-12", 90),
      f("elevaciones-laterales", "Elevaciones laterales", 3, "12-15", 60),
      f("face-pull", "Face pull", 3, "15", 60),
    ],
  },
  {
    titulo: "Pierna A",
    notas: "Controla la bajada (2-3 s) en sentadilla y peso muerto rumano.",
    ejercicios: [
      f("sentadilla-con-barra", "Sentadilla con barra", 4, "6-8", 180, "RPE 8"),
      f("peso-muerto-rumano", "Peso muerto rumano", 3, "8-10", 120),
      f("prensa-de-piernas", "Prensa de piernas", 3, "10-12", 90),
      f("curl-femoral-tumbado", "Curl femoral tumbado", 3, "12", 60),
      f("elevacion-de-gemelos-de-pie", "Elevación de gemelos de pie", 4, "12-15", 60),
      f("plancha", "Plancha", 3, "40 s", 45),
    ],
  },
  {
    titulo: "Cuerpo completo (principiante)",
    notas: "Técnica antes que peso. Deja 2-3 repeticiones en reserva.",
    ejercicios: [
      f("sentadilla-goblet", "Sentadilla goblet", 3, "10-12", 90),
      f("flexiones", "Flexiones", 3, "8-12", 90, "", "Si no salen, con las manos en un banco."),
      f("remo-sentado-en-polea", "Remo sentado en polea", 3, "10-12", 90),
      f("puente-de-gluteo", "Puente de glúteo", 3, "15", 60),
      f("dead-bug-bicho-muerto", "Dead bug (bicho muerto)", 3, "10 por lado", 45),
      c("caminar", "Caminar en cinta inclinada", 15, 2, "Inclinación 8-10 %"),
    ],
  },
  {
    titulo: "Cardio suave (zona 2)",
    notas: "Ritmo cómodo: tienes que poder hablar con frases completas.",
    ejercicios: [c("bici", "Bici estática", 40, 2)],
  },
  {
    titulo: "HIIT en bici",
    notas: "Calienta bien antes de los intervalos.",
    ejercicios: [
      c("bici", "Calentamiento", 8, 2),
      c("hiit", "Intervalos en bici", 10, 5, "10 × (30 s fuerte + 30 s suave)"),
      c("bici", "Vuelta a la calma", 5, 1),
    ],
  },
];
