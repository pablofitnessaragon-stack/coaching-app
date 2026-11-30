"use server";

/**
 * El cliente apunta lo que ha hecho de su entreno. Solo puede usar la
 * función registrar_entreno de la base de datos, que comprueba que el
 * entreno es suyo y que tiene acceso al portal.
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { crearClienteServidor } from "@/lib/supabase/server";

const esquema = z.object({
  hechos: z.array(z.number().int().min(0).max(39)).max(40),
  sensacion: z.number().int().min(1).max(5).nullable(),
  comentario: z.string().max(1000),
  terminado: z.boolean(),
});
export type RegistroEntreno = z.infer<typeof esquema>;

export async function registrarEntreno(id: string, datos: RegistroEntreno): Promise<{ ok?: boolean; error?: string }> {
  const r = esquema.safeParse(datos);
  if (!r.success) return { error: "Datos no válidos" };
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc("registrar_entreno", {
    p_entreno: id,
    p_hechos: [...new Set(r.data.hechos)].sort((a, b) => a - b),
    p_sensacion: r.data.sensacion,
    p_comentario: r.data.comentario,
    p_terminado: r.data.terminado,
  });
  if (error) return { error: "No se ha podido guardar. Inténtalo de nuevo." };
  revalidatePath("/portal/entrenamiento");
  revalidatePath("/portal");
  return { ok: true };
}
