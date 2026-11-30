"use server";

/**
 * Acciones del entrenador para el entrenamiento: ejercicios propios,
 * plantillas y entrenos de cada cliente. Las reglas RLS comprueban además que
 * todo sea suyo o de sus clientes.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirEntrenador } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { EQUIPOS, GRUPOS, type Equipo, type Grupo } from "@/lib/entrenamiento/biblioteca";
import { PLANTILLAS_EJEMPLO, esFechaIso, esquemaSesion, lunesDe, sumarDias, tipoSesion, type Sesion } from "@/lib/entrenamiento/rutina";

export interface EstadoEntreno {
  error?: string;
  ok?: boolean;
}

/** Lee y valida la sesión que manda el editor (va en JSON en el campo "sesion"). */
function leerSesion(fd: FormData): { sesion: Sesion } | { error: string } {
  let crudo: unknown;
  try {
    crudo = JSON.parse(String(fd.get("sesion") ?? ""));
  } catch {
    return { error: "No se ha podido leer el entreno. Recarga la página e inténtalo de nuevo." };
  }
  const r = esquemaSesion.safeParse(crudo);
  if (!r.success) {
    const i = r.error.issues[0];
    const donde = i.path[0] === "ejercicios" && typeof i.path[1] === "number" ? `Bloque ${i.path[1] + 1}: ` : "";
    return { error: donde + i.message };
  }
  return { sesion: r.data };
}

// ---------- Ejercicios propios ----------
const esquemaPropio = z.object({
  nombre: z.string().trim().min(2, "Escribe el nombre").max(120),
  grupo: z.enum(Object.keys(GRUPOS) as [Grupo, ...Grupo[]]),
  equipo: z.enum(Object.keys(EQUIPOS) as [Equipo, ...Equipo[]]),
  pasos: z.string().default(""),
  video_url: z.preprocess(
    (v) => (v === "" || v == null ? null : v),
    z.string().trim().regex(/^https:\/\//, "El enlace tiene que empezar por https://").nullable(),
  ),
});

export async function crearEjercicioPropio(_: EstadoEntreno, fd: FormData): Promise<EstadoEntreno> {
  await exigirEntrenador();
  const r = esquemaPropio.safeParse(Object.fromEntries(fd.entries()));
  if (!r.success) return { error: r.error.issues[0].message };
  const pasos = r.data.pasos.split("\n").map((p) => p.trim()).filter(Boolean).slice(0, 10);
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("ejercicios_propios").insert({ ...r.data, pasos });
  if (error) return { error: "No se ha podido guardar: " + error.message };
  revalidatePath("/entrenamiento");
  return { ok: true };
}

export async function borrarEjercicioPropio(id: string) {
  await exigirEntrenador();
  const supabase = await crearClienteServidor();
  await supabase.from("ejercicios_propios").delete().eq("id", id);
  revalidatePath("/entrenamiento");
}

// ---------- Plantillas ----------
export async function guardarPlantilla(_: EstadoEntreno, fd: FormData): Promise<EstadoEntreno> {
  await exigirEntrenador();
  const leida = leerSesion(fd);
  if ("error" in leida) return { error: leida.error };
  const { sesion } = leida;
  const fila = { titulo: sesion.titulo, notas: sesion.notas, ejercicios: sesion.ejercicios, tipo: tipoSesion(sesion.ejercicios) };
  const id = String(fd.get("id") ?? "");
  const supabase = await crearClienteServidor();
  const { error } = id
    ? await supabase.from("plantillas_entrenamiento").update(fila).eq("id", id)
    : await supabase.from("plantillas_entrenamiento").insert(fila);
  if (error) return { error: "No se ha podido guardar: " + error.message };
  revalidatePath("/entrenamiento/plantillas");
  redirect("/entrenamiento/plantillas");
}

export async function borrarPlantilla(id: string) {
  await exigirEntrenador();
  const supabase = await crearClienteServidor();
  await supabase.from("plantillas_entrenamiento").delete().eq("id", id);
  revalidatePath("/entrenamiento/plantillas");
  redirect("/entrenamiento/plantillas");
}

export async function cargarPlantillasEjemplo() {
  await exigirEntrenador();
  const supabase = await crearClienteServidor();
  await supabase.from("plantillas_entrenamiento").insert(
    PLANTILLAS_EJEMPLO.map((p) => ({ titulo: p.titulo, notas: p.notas, ejercicios: p.ejercicios, tipo: tipoSesion(p.ejercicios) })),
  );
  revalidatePath("/entrenamiento/plantillas");
}

// ---------- Entrenos de un cliente ----------
export async function guardarEntreno(_: EstadoEntreno, fd: FormData): Promise<EstadoEntreno> {
  await exigirEntrenador();
  const clienteId = String(fd.get("cliente_id") ?? "");
  const fecha = String(fd.get("fecha") ?? "");
  if (!esFechaIso(fecha)) return { error: "Elige una fecha" };
  const leida = leerSesion(fd);
  if ("error" in leida) return { error: leida.error };
  const { sesion } = leida;
  const fila = { titulo: sesion.titulo, notas: sesion.notas, ejercicios: sesion.ejercicios, tipo: tipoSesion(sesion.ejercicios) };
  const id = String(fd.get("id") ?? "");
  const supabase = await crearClienteServidor();

  if (id) {
    const { error } = await supabase.from("entrenamientos").update({ ...fila, fecha }).eq("id", id);
    if (error) return { error: "No se ha podido guardar: " + error.message };
  } else {
    // "Repetir N semanas": el mismo entreno ese día de la semana durante N semanas
    const semanas = Math.min(12, Math.max(1, Number(fd.get("repetir_semanas")) || 1));
    const filas = Array.from({ length: semanas }, (_, i) => ({ ...fila, cliente_id: clienteId, fecha: sumarDias(fecha, 7 * i) }));
    const { error } = await supabase.from("entrenamientos").insert(filas);
    if (error) return { error: "No se ha podido guardar: " + error.message };
  }
  revalidatePath(`/clientes/${clienteId}/entrenamiento`);
  redirect(`/clientes/${clienteId}/entrenamiento?semana=${lunesDe(fecha)}`);
}

export async function borrarEntreno(id: string, clienteId: string, fecha: string) {
  await exigirEntrenador();
  const supabase = await crearClienteServidor();
  await supabase.from("entrenamientos").delete().eq("id", id);
  revalidatePath(`/clientes/${clienteId}/entrenamiento`);
  redirect(`/clientes/${clienteId}/entrenamiento?semana=${lunesDe(fecha)}`);
}

/** Copia los entrenos de una semana a la siguiente (sin lo que apuntó el cliente). */
export async function copiarSemana(clienteId: string, lunes: string): Promise<EstadoEntreno> {
  await exigirEntrenador();
  if (!esFechaIso(lunes)) return { error: "Semana no válida" };
  const supabase = await crearClienteServidor();
  const siguiente = sumarDias(lunes, 7);
  const { count } = await supabase
    .from("entrenamientos")
    .select("id", { count: "exact", head: true })
    .eq("cliente_id", clienteId)
    .gte("fecha", siguiente)
    .lte("fecha", sumarDias(siguiente, 6));
  if (count) return { error: "La semana siguiente ya tiene entrenos. Bórralos antes o añádelos a mano." };
  const { data } = await supabase
    .from("entrenamientos")
    .select("fecha, titulo, tipo, notas, ejercicios")
    .eq("cliente_id", clienteId)
    .gte("fecha", lunes)
    .lte("fecha", sumarDias(lunes, 6));
  if (!data?.length) return { error: "Esta semana no tiene entrenos que copiar." };
  const { error } = await supabase
    .from("entrenamientos")
    .insert(data.map((e) => ({ ...e, cliente_id: clienteId, fecha: sumarDias(e.fecha, 7) })));
  if (error) return { error: "No se ha podido copiar: " + error.message };
  revalidatePath(`/clientes/${clienteId}/entrenamiento`);
  redirect(`/clientes/${clienteId}/entrenamiento?semana=${siguiente}`);
}
