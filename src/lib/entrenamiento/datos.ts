/**
 * Lectura de entrenamiento desde Supabase. Las reglas RLS deciden qué ve cada
 * uno: el entrenador lo suyo y el de sus clientes; el cliente solo sus
 * entrenos y los ejercicios propios de su entrenador.
 */
import { crearClienteServidor } from "@/lib/supabase/server";
import type { EjercicioPropioFila } from "./biblioteca";
import type { Bloque, TipoSesion } from "./rutina";

export interface PlantillaFila {
  id: string;
  titulo: string;
  tipo: TipoSesion;
  notas: string;
  ejercicios: Bloque[];
  updated_at: string;
}

export interface EntrenoFila {
  id: string;
  cliente_id: string;
  fecha: string;
  titulo: string;
  tipo: TipoSesion;
  notas: string;
  ejercicios: Bloque[];
  hechos: number[];
  sensacion: number | null;
  comentario_cliente: string | null;
  completado_en: string | null;
}

const COLUMNAS_ENTRENO =
  "id, cliente_id, fecha, titulo, tipo, notas, ejercicios, hechos, sensacion, comentario_cliente, completado_en";

export async function obtenerEjerciciosPropios(): Promise<EjercicioPropioFila[]> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("ejercicios_propios")
    .select("id, nombre, grupo, equipo, pasos, video_url")
    .order("nombre");
  return (data ?? []) as EjercicioPropioFila[];
}

export async function obtenerPlantillas(): Promise<PlantillaFila[]> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("plantillas_entrenamiento")
    .select("id, titulo, tipo, notas, ejercicios, updated_at")
    .order("titulo");
  return (data ?? []) as PlantillaFila[];
}

export async function obtenerPlantilla(id: string): Promise<PlantillaFila | null> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("plantillas_entrenamiento")
    .select("id, titulo, tipo, notas, ejercicios, updated_at")
    .eq("id", id)
    .maybeSingle();
  return (data as PlantillaFila) ?? null;
}

/** Entrenos de un cliente entre dos fechas (ambas incluidas), por fecha. */
export async function obtenerEntrenos(clienteId: string, desde: string, hasta: string): Promise<EntrenoFila[]> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("entrenamientos")
    .select(COLUMNAS_ENTRENO)
    .eq("cliente_id", clienteId)
    .gte("fecha", desde)
    .lte("fecha", hasta)
    .order("fecha")
    .order("created_at");
  return (data ?? []) as EntrenoFila[];
}

export async function obtenerEntreno(id: string): Promise<EntrenoFila | null> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from("entrenamientos").select(COLUMNAS_ENTRENO).eq("id", id).maybeSingle();
  return (data as EntrenoFila) ?? null;
}
