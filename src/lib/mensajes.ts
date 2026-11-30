/**
 * Mensajes entre entrenador y cliente: temas y notas rápidas.
 *
 * Las notas rápidas son frases ya escritas que el cliente toca desde el móvil
 * para avisar en un segundo ("este día se me complica"). Puede cambiarlas o
 * añadir lo que quiera antes de enviar.
 */

export type TemaMensaje = "general" | "objetivos" | "dieta" | "entreno" | "dia";

export const TEMAS: Record<TemaMensaje, { texto: string; icono: string }> = {
  general: { texto: "General", icono: "💬" },
  objetivos: { texto: "Objetivos", icono: "🎯" },
  dieta: { texto: "Dieta", icono: "🍽️" },
  entreno: { texto: "Entreno", icono: "🏋️" },
  dia: { texto: "Un día concreto", icono: "📅" },
};

export const ES_TEMA = (v: unknown): v is TemaMensaje => typeof v === "string" && v in TEMAS;

export interface NotaRapida {
  texto: string;
  tema: TemaMensaje;
  /** Si pide elegir un día. */
  conFecha?: boolean;
}

export const NOTAS_RAPIDAS: NotaRapida[] = [
  { texto: "Este día se me complica", tema: "dia", conFecha: true },
  { texto: "Hoy no puedo entrenar", tema: "entreno", conFecha: true },
  { texto: "Tengo una duda con mis objetivos", tema: "objetivos" },
  { texto: "Me está costando cumplir la dieta", tema: "dieta" },
  { texto: "Tengo mucha hambre estos días", tema: "dieta" },
  { texto: "Me noto sin energía", tema: "general" },
  { texto: "Tengo una molestia o lesión", tema: "entreno" },
  { texto: "¿Podemos hablar por videollamada?", tema: "general" },
];

/** Fecha corta en español: "jue 4 dic". */
export function fmtDia(iso: string): string {
  return new Date(iso + "T12:00:00").toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" });
}

/** Hora y día de un mensaje en la hora de España (el servidor está en UTC). */
export function fmtMomento(iso: string, ahora = new Date()): string {
  const zona = "Europe/Madrid";
  const d = new Date(iso);
  const dia = (x: Date) => x.toLocaleDateString("es-ES", { timeZone: zona });
  const hora = d.toLocaleTimeString("es-ES", { timeZone: zona, hour: "2-digit", minute: "2-digit" });
  if (dia(d) === dia(ahora)) return hora;
  const ayer = new Date(ahora.getTime() - 86400000);
  if (dia(d) === dia(ayer)) return `ayer ${hora}`;
  return `${d.toLocaleDateString("es-ES", { timeZone: zona, day: "numeric", month: "short" })} ${hora}`;
}
