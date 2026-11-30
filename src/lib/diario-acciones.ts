"use server";

/**
 * Acciones del diario de comidas (las usan el cliente desde su portal y el
 * entrenador desde la ficha). Las kcal y macros se calculan AQUÍ, en el
 * servidor, a partir de la base de alimentos: no nos fiamos de lo que mande el
 * navegador. Las reglas RLS comprueban además quién puede tocar cada diario.
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { crearClienteServidor } from "./supabase/server";
import { alimentoBase, type Alimento } from "./alimentos/base";
import { obtenerAlimentoPropio } from "./diario-datos";
import { COMIDAS, gramosDe, leerCantidad, valoresDeCantidad } from "./nutrition/diario";
import { fmt } from "./nutrition/tipos";

export interface EstadoDiario {
  error?: string;
  ok?: boolean;
  /** Texto de confirmación ("Añadido: 150 g de arroz") */
  mensaje?: string;
  /** Alimento recién creado (para seleccionarlo al momento) */
  nuevoRef?: string;
}

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

function refrescar(clienteId: string) {
  revalidatePath("/portal", "layout");
  revalidatePath(`/clientes/${clienteId}`, "layout");
}

async function buscarAlimento(ref: string): Promise<Alimento | null> {
  if (ref.startsWith("base:")) return alimentoBase(ref) ?? null;
  if (!z.string().uuid().safeParse(ref).success) return null;
  return obtenerAlimentoPropio(ref);
}

/** Apunta un alimento en el diario de un día. */
export async function apuntarComida(clienteId: string, _: EstadoDiario, fd: FormData): Promise<EstadoDiario> {
  const fecha = String(fd.get("fecha") ?? "");
  const comida = String(fd.get("comida") ?? "");
  const ref = String(fd.get("ref") ?? "");
  const medida = String(fd.get("medida") ?? "g");
  const cantidad = leerCantidad(fd.get("cantidad") as string | null);

  if (!FECHA.test(fecha)) return { error: "Fecha no válida" };
  if (!(COMIDAS as readonly string[]).includes(comida)) return { error: "Elige la comida (desayuno, comida...)" };
  if (!ref) return { error: "Busca y elige un alimento" };
  if (cantidad == null) return { error: "Escribe la cantidad" };

  const alimento = await buscarAlimento(ref);
  if (!alimento) return { error: "No encuentro ese alimento" };

  // "g" = en gramos; si no, el número de la medida casera elegida
  let gramosPorMedida: number | null = null;
  let textoMedida: string | null = null;
  if (medida !== "g") {
    const m = alimento.medidas[Number(medida)];
    if (!m) return { error: "Medida no válida" };
    gramosPorMedida = m.gramos;
    // "vaso (250 ml)" ya dice cuánto es; si no, añadimos los gramos
    textoMedida = `${fmt(cantidad, cantidad % 1 ? 1 : 0)} × ${m.nombre}${m.nombre.includes("(") ? "" : ` (${fmt(m.gramos)} g)`}`;
  }
  const gramos = gramosDe(cantidad, gramosPorMedida);
  if (gramos <= 0 || gramos > 5000) return { error: "La cantidad no parece correcta (máximo 5 kg)" };

  const v = valoresDeCantidad(alimento, gramos);
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("comidas_registradas").insert({
    cliente_id: clienteId,
    fecha,
    comida,
    alimento_ref: alimento.ref,
    nombre: alimento.marca ? `${alimento.nombre} (${alimento.marca})` : alimento.nombre,
    gramos,
    medida: textoMedida,
    ...v,
  });
  if (error) return { error: "No se ha podido guardar. ¿Tienes acceso activado?" };
  refrescar(clienteId);
  return { ok: true, mensaje: `Añadido: ${fmt(gramos)} g de ${alimento.nombre.toLowerCase()} (${fmt(v.kcal)} kcal)` };
}

/** Borra una línea del diario. */
export async function borrarComida(clienteId: string, id: string) {
  const supabase = await crearClienteServidor();
  await supabase.from("comidas_registradas").delete().eq("id", id).eq("cliente_id", clienteId);
  refrescar(clienteId);
}

/** Cambia el tipo de día (entreno / descanso / intenso) de una fecha. */
export async function cambiarTipoDia(clienteId: string, fecha: string, fd: FormData) {
  const tipo = String(fd.get("tipo_dia") ?? "");
  if (!FECHA.test(fecha) || !["entreno", "descanso", "entreno_intenso"].includes(tipo)) return;
  const supabase = await crearClienteServidor();
  await supabase.from("dias_diario").upsert({ cliente_id: clienteId, fecha, tipo_dia: tipo });
  refrescar(clienteId);
}

/** Copia todo lo apuntado en un día a otro (p. ej. "repetir lo de ayer"). */
export async function repetirDia(clienteId: string, desde: string, hasta: string) {
  if (!FECHA.test(desde) || !FECHA.test(hasta)) return;
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("comidas_registradas")
    .select("comida, alimento_ref, nombre, gramos, medida, kcal, proteina_g, carbohidratos_g, grasa_g, fibra_g")
    .eq("cliente_id", clienteId)
    .eq("fecha", desde)
    .order("created_at");
  if (!data || data.length === 0) return;
  await supabase.from("comidas_registradas").insert(data.map((c) => ({ ...c, cliente_id: clienteId, fecha: hasta })));
  refrescar(clienteId);
}

const num = (min: number, max: number, msg: string) =>
  z.preprocess((v) => (v === "" || v == null ? 0 : Number(String(v).replace(",", "."))), z.number({ message: msg }).min(min, msg).max(max, msg));

const esquemaAlimento = z.object({
  nombre: z.string().trim().min(2, "Escribe el nombre").max(120),
  marca: z.preprocess((v) => (v === "" ? null : v), z.string().trim().max(80).nullable()),
  kcal: num(0, 950, "Kcal por 100 g entre 0 y 950"),
  proteina_g: num(0, 100, "Proteína por 100 g entre 0 y 100"),
  carbohidratos_g: num(0, 100, "Carbohidratos por 100 g entre 0 y 100"),
  grasa_g: num(0, 100, "Grasa por 100 g entre 0 y 100"),
  fibra_g: num(0, 100, "Fibra por 100 g entre 0 y 100"),
  racion_nombre: z.preprocess((v) => (v === "" ? null : v), z.string().trim().max(40).nullable()),
  racion_g: z.preprocess(
    (v) => (v === "" || v == null ? null : Number(String(v).replace(",", "."))),
    z.number({ message: "Gramos de la ración no válidos" }).positive("Gramos de la ración no válidos").max(2000).nullable(),
  ),
});

/** Crea un alimento propio (lo que pone la etiqueta, por 100 g). */
export async function crearAlimentoPropio(_: EstadoDiario, fd: FormData): Promise<EstadoDiario> {
  const r = esquemaAlimento.safeParse(Object.fromEntries(fd.entries()));
  if (!r.success) return { error: r.error.issues[0].message };
  const d = r.data;
  if (d.kcal === 0 && d.proteina_g + d.carbohidratos_g + d.grasa_g > 0) {
    return { error: "Faltan las kcal por 100 g (míralas en la etiqueta)" };
  }
  if (d.proteina_g + d.carbohidratos_g + d.grasa_g + d.fibra_g > 100.5) {
    return { error: "Los macros suman más de 100 g por cada 100 g: revisa los números" };
  }
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("alimentos_propios")
    .insert({ ...d, racion_nombre: d.racion_g ? d.racion_nombre || "ración" : null })
    .select("id")
    .single();
  if (error || !data) return { error: "No se ha podido guardar el alimento" };
  revalidatePath("/portal", "layout");
  revalidatePath("/clientes", "layout");
  return { ok: true, mensaje: `Alimento «${d.nombre}» creado`, nuevoRef: data.id };
}
