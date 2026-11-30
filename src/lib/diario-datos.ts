/**
 * Lectura de datos del diario de comidas. Todas las consultas pasan por las
 * reglas RLS: cada usuario solo recibe lo que le corresponde.
 */
import { crearClienteServidor } from "./supabase/server";
import type { Alimento } from "./alimentos/base";
import type { Comida, Valores } from "./nutrition/diario";
import type { TipoDia } from "./nutrition/tipos";
import type { ObjetivoDiaFila } from "./datos";

export interface ComidaRegistrada extends Valores {
  id: string;
  cliente_id: string;
  fecha: string;
  comida: Comida;
  alimento_ref: string | null;
  nombre: string;
  gramos: number;
  medida: string | null;
  created_at: string;
}

const NUM: (keyof ComidaRegistrada)[] = ["gramos", "kcal", "proteina_g", "carbohidratos_g", "grasa_g", "fibra_g"];

/** Comidas de un cliente entre dos fechas (incluidas), en orden de apunte. */
export async function obtenerComidas(clienteId: string, desde: string, hasta: string): Promise<ComidaRegistrada[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("comidas_registradas")
    .select("id, cliente_id, fecha, comida, alimento_ref, nombre, gramos, medida, kcal, proteina_g, carbohidratos_g, grasa_g, fibra_g, created_at")
    .eq("cliente_id", clienteId)
    .gte("fecha", desde)
    .lte("fecha", hasta)
    .order("created_at");
  if (error) throw error;
  return (data as ComidaRegistrada[]).map((c) => {
    const copia = { ...c };
    for (const k of NUM) (copia[k] as unknown) = Number(copia[k]);
    return copia;
  });
}

/** Tipo de día apuntado para cada fecha (solo las que lo tienen). */
export async function obtenerTiposDia(clienteId: string, desde: string, hasta: string): Promise<Record<string, TipoDia>> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("dias_diario")
    .select("fecha, tipo_dia")
    .eq("cliente_id", clienteId)
    .gte("fecha", desde)
    .lte("fecha", hasta);
  return Object.fromEntries(((data as { fecha: string; tipo_dia: TipoDia }[]) ?? []).map((d) => [d.fecha, d.tipo_dia]));
}

/**
 * Días con entreno planificado (si el módulo de entrenamiento está instalado).
 * Sirve para proponer "día de entreno" sin que el cliente tenga que marcarlo.
 * Si la tabla todavía no existe, devuelve un conjunto vacío.
 */
export async function obtenerDiasConEntreno(clienteId: string, desde: string, hasta: string): Promise<Set<string>> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("entrenamientos")
    .select("fecha")
    .eq("cliente_id", clienteId)
    .gte("fecha", desde)
    .lte("fecha", hasta);
  if (error || !data) return new Set();
  return new Set((data as { fecha: string }[]).map((d) => d.fecha));
}

/** Alimentos propios visibles para el usuario conectado, con el mismo formato que la base. */
export async function obtenerAlimentosPropios(): Promise<Alimento[]> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("alimentos_propios")
    .select("id, nombre, marca, kcal, proteina_g, carbohidratos_g, grasa_g, fibra_g, racion_nombre, racion_g, cliente_id")
    .order("nombre");
  return ((data as FilaAlimentoPropio[]) ?? []).map(alimentoDeFila);
}

/** Un alimento propio por id (null si no existe o no se puede ver). */
export async function obtenerAlimentoPropio(id: string): Promise<Alimento | null> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("alimentos_propios")
    .select("id, nombre, marca, kcal, proteina_g, carbohidratos_g, grasa_g, fibra_g, racion_nombre, racion_g, cliente_id")
    .eq("id", id)
    .maybeSingle();
  return data ? alimentoDeFila(data as FilaAlimentoPropio) : null;
}

interface FilaAlimentoPropio {
  id: string;
  nombre: string;
  marca: string | null;
  kcal: number;
  proteina_g: number;
  carbohidratos_g: number;
  grasa_g: number;
  fibra_g: number;
  racion_nombre: string | null;
  racion_g: number | null;
  cliente_id: string | null;
}

function alimentoDeFila(f: FilaAlimentoPropio): Alimento {
  return {
    ref: f.id,
    nombre: f.nombre,
    marca: f.marca,
    grupo: f.cliente_id ? "Creados por el cliente" : "Creados por el entrenador",
    kcal: Number(f.kcal),
    proteina_g: Number(f.proteina_g),
    carbohidratos_g: Number(f.carbohidratos_g),
    grasa_g: Number(f.grasa_g),
    fibra_g: Number(f.fibra_g),
    medidas: f.racion_g ? [{ nombre: f.racion_nombre || "ración", gramos: Number(f.racion_g) }] : [],
    propio: true,
  };
}

/** Objetivos del plan activo como Valores por tipo de día. */
export function objetivosPorTipo(objetivos: ObjetivoDiaFila[]): Partial<Record<TipoDia, Valores>> {
  return Object.fromEntries(
    objetivos.map((o) => [
      o.tipo_dia,
      { kcal: o.kcal, proteina_g: o.proteina_g, carbohidratos_g: o.carbohidratos_g, grasa_g: o.grasa_g, fibra_g: o.fibra_g },
    ]),
  );
}

/**
 * Tipo de día que toca: el que se apuntó; si no, "entreno" si hay un entreno
 * planificado ese día; si no, el primero que tenga el plan (si el plan solo
 * tiene descanso, descanso).
 */
export function tipoDiaDe(
  fecha: string,
  apuntados: Record<string, TipoDia>,
  conEntreno: Set<string>,
  disponibles: TipoDia[],
): TipoDia | null {
  if (apuntados[fecha]) return apuntados[fecha];
  if (disponibles.length === 0) return null;
  if (conEntreno.has(fecha) && disponibles.includes("entreno")) return "entreno";
  if (conEntreno.size > 0 && disponibles.includes("descanso")) return "descanso";
  return disponibles[0];
}
