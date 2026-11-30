"use server";

/**
 * Enviar y borrar mensajes. Sirve para el entrenador y para el cliente: la
 * base de datos (RLS) comprueba que cada uno solo escriba en su conversación
 * y apunta quién lo ha escrito.
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirEntrenador } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { ES_TEMA } from "@/lib/mensajes";

export interface EstadoMensaje {
  error?: string;
  ok?: number;
}

const esquema = z.object({
  texto: z.string().trim().min(1, "Escribe algo antes de enviar.").max(4000, "El mensaje es demasiado largo."),
  tema: z.string().refine(ES_TEMA).catch("general"),
  fecha: z.preprocess((v) => (v ? v : null), z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable()).catch(null),
});

export async function enviarMensaje(clienteId: string, estado: EstadoMensaje, fd: FormData): Promise<EstadoMensaje> {
  const r = esquema.safeParse({ texto: fd.get("texto") ?? "", tema: fd.get("tema") ?? "general", fecha: fd.get("fecha") });
  if (!r.success) return { error: r.error.issues[0]?.message ?? "Revisa el mensaje." };
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("mensajes").insert({ cliente_id: clienteId, ...r.data });
  if (error) return { error: "No se pudo enviar. Inténtalo de nuevo." };
  // Refresca la conversación y los avisos de "sin leer" de la cabecera
  revalidatePath("/", "layout");
  return { ok: (estado.ok ?? 0) + 1 };
}

/** Solo el entrenador puede borrar mensajes. */
export async function borrarMensaje(clienteId: string, mensajeId: string) {
  await exigirEntrenador();
  const supabase = await crearClienteServidor();
  await supabase.from("mensajes").delete().eq("id", mensajeId).eq("cliente_id", clienteId);
  revalidatePath("/", "layout");
}
