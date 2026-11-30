/**
 * Lectura de datos desde Supabase. Todas las consultas pasan por las reglas
 * RLS, así que cada usuario solo recibe lo que le corresponde.
 */
import { crearClienteServidor } from "./supabase/server";
import type { ConfigPlan } from "./nutrition/plan";
import type { Objetivo, Sexo, TipoDia } from "./nutrition/tipos";
import type { EstiloVida } from "./nutrition/gasto-total";
import type { TemaMensaje } from "./mensajes";

export interface Cliente {
  id: string;
  entrenador_id: string;
  /** Cuenta del portal enlazada a esta ficha (null si no tiene). */
  usuario_id: string | null;
  /** El cliente solo ve sus datos si el entrenador le ha dado acceso. */
  acceso_portal: boolean;
  nombre: string;
  email: string | null;
  telefono: string | null;
  sexo: Sexo;
  fecha_nacimiento: string;
  altura_cm: number;
  peso_inicial_kg: number;
  grasa_inicial_pct: number | null;
  objetivo: Objetivo;
  estilo_vida: EstiloVida;
  pasos_diarios: number | null;
  dias_entreno: number | null;
  tipo_entreno: string[];
  tipo_dieta: "omnivora" | "vegetariana" | "vegana" | "pescetariana";
  alimentos_no_gustan: string | null;
  alergias: string | null;
  intolerancias: string | null;
  comidas_al_dia: number | null;
  horarios: string | null;
  fecha_inicio: string;
  activo: boolean;
  es_ejemplo: boolean;
  consentimiento_salud: boolean;
  consentimiento_fecha: string | null;
  consentimiento_version: string | null;
  created_at: string;
  updated_at: string;
}

export interface Peso {
  id: string;
  cliente_id: string;
  fecha: string;
  peso_kg: number;
  nota: string | null;
}

export interface ObjetivoDiaFila {
  tipo_dia: TipoDia;
  kcal: number;
  proteina_g: number;
  grasa_g: number;
  carbohidratos_g: number;
  fibra_g: number;
  agua_l: number;
}

export interface PlanFila {
  id: string;
  cliente_id: string;
  config: ConfigPlan;
  datos_cliente: { pesoKg: number; edad: number; grasaPct: number | null };
  peso_referencia_kg: number;
  media_semanal_kcal: number;
  motivo: string | null;
  activo: boolean;
  created_at: string;
  objetivos_dia: ObjetivoDiaFila[];
}

export interface FormularioAlta {
  id: string;
  token: string;
  nombre_previsto: string | null;
  estado: "pendiente" | "recibido" | "convertido";
  respuestas: import("./formulario-alta").Respuestas | null;
  consentimiento_fecha: string | null;
  consentimiento_version: string | null;
  enviado_at: string | null;
  cliente_id: string | null;
  caduca_at: string;
  created_at: string;
}

export interface Medida {
  id: string;
  fecha: string;
  cuello_cm: number | null;
  cintura_cm: number | null;
  cadera_cm: number | null;
  pecho_cm: number | null;
  brazo_cm: number | null;
  muslo_cm: number | null;
  grasa_pct: number | null;
  grasa_metodo: string | null;
  nota: string | null;
}

export interface Nota {
  id: string;
  texto: string;
  created_at: string;
}

/** Postgres devuelve los "numeric" como texto: los pasamos a número. */
function num<T>(fila: T, campos: (keyof T)[]): T {
  const copia = { ...fila };
  for (const c of campos) {
    const v = copia[c] as unknown;
    if (v != null) (copia[c] as unknown) = Number(v);
  }
  return copia;
}

const NUM_CLIENTE: (keyof Cliente)[] = ["altura_cm", "peso_inicial_kg", "grasa_inicial_pct"];
const NUM_OBJ: (keyof ObjetivoDiaFila)[] = ["kcal", "proteina_g", "grasa_g", "carbohidratos_g", "fibra_g", "agua_l"];

function normalizarPlan(p: PlanFila): PlanFila {
  const orden: TipoDia[] = ["entreno", "entreno_intenso", "descanso"];
  return {
    ...num(p, ["peso_referencia_kg", "media_semanal_kcal"]),
    objetivos_dia: (p.objetivos_dia ?? [])
      .map((o) => num(o, NUM_OBJ))
      .sort((a, b) => orden.indexOf(a.tipo_dia) - orden.indexOf(b.tipo_dia)),
  };
}

export async function listarClientes(): Promise<Cliente[]> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from("clientes").select("*").order("nombre");
  if (error) throw error;
  return (data as Cliente[]).map((c) => num(c, NUM_CLIENTE));
}

export async function obtenerCliente(id: string): Promise<Cliente | null> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from("clientes").select("*").eq("id", id).maybeSingle();
  return data ? num(data as Cliente, NUM_CLIENTE) : null;
}

export async function obtenerPesos(clienteIds: string[]): Promise<Peso[]> {
  if (clienteIds.length === 0) return [];
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("registros_peso")
    .select("id, cliente_id, fecha, peso_kg, nota")
    .in("cliente_id", clienteIds)
    .order("fecha");
  if (error) throw error;
  return (data as Peso[]).map((p) => num(p, ["peso_kg"]));
}

export async function obtenerPlanes(clienteIds: string[], soloActivos = false): Promise<PlanFila[]> {
  if (clienteIds.length === 0) return [];
  const supabase = await crearClienteServidor();
  let q = supabase
    .from("planes_nutricionales")
    .select("*, objetivos_dia(*)")
    .in("cliente_id", clienteIds)
    .order("created_at", { ascending: false });
  if (soloActivos) q = q.eq("activo", true);
  const { data, error } = await q;
  if (error) throw error;
  return (data as PlanFila[]).map(normalizarPlan);
}

export async function obtenerNotas(clienteId: string): Promise<Nota[]> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("notas_cliente")
    .select("id, texto, created_at")
    .eq("cliente_id", clienteId)
    .order("created_at", { ascending: false });
  return (data as Nota[]) ?? [];
}

export async function listarFormulariosAlta(): Promise<FormularioAlta[]> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from("formularios_alta").select("*").order("created_at", { ascending: false });
  return (data as FormularioAlta[]) ?? [];
}

export async function obtenerFormularioAlta(id: string): Promise<FormularioAlta | null> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from("formularios_alta").select("*").eq("id", id).maybeSingle();
  return (data as FormularioAlta) ?? null;
}

/** Cuestionario inicial con el que se creó la ficha de un cliente (si lo hay). */
export async function obtenerAltaDeCliente(clienteId: string): Promise<FormularioAlta | null> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from("formularios_alta").select("*").eq("cliente_id", clienteId).maybeSingle();
  return (data as FormularioAlta) ?? null;
}

/** Medidas corporales del cliente, de la más antigua a la más reciente. */
export async function obtenerMedidas(clienteId: string): Promise<Medida[]> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("medidas")
    .select("id, fecha, cuello_cm, cintura_cm, cadera_cm, pecho_cm, brazo_cm, muslo_cm, grasa_pct, grasa_metodo, nota")
    .eq("cliente_id", clienteId)
    .order("fecha");
  return ((data as Medida[]) ?? []).map((m) => num(m, ["cuello_cm", "cintura_cm", "cadera_cm", "pecho_cm", "brazo_cm", "muslo_cm", "grasa_pct"]));
}

/* ---------- Mensajes entre entrenador y cliente ---------- */

export interface Mensaje {
  id: string;
  cliente_id: string;
  de_entrenador: boolean;
  texto: string;
  tema: TemaMensaje;
  fecha: string | null;
  leido_at: string | null;
  created_at: string;
}

/** Conversación de un cliente, de la más antigua a la más reciente (las últimas 300). */
export async function obtenerMensajes(clienteId: string): Promise<Mensaje[]> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("mensajes")
    .select("id, cliente_id, de_entrenador, texto, tema, fecha, leido_at, created_at")
    .eq("cliente_id", clienteId)
    .order("created_at", { ascending: false })
    .limit(300);
  return ((data as Mensaje[]) ?? []).reverse();
}

/**
 * Mensajes sin leer que le han escrito al usuario conectado, por cliente.
 * Para el entrenador: los que le han escrito sus clientes. Para el cliente:
 * los que le ha escrito su entrenador. (Las reglas RLS ya filtran por persona.)
 */
export async function contarSinLeer(soyEntrenador: boolean): Promise<Record<string, number>> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("mensajes")
    .select("cliente_id")
    .is("leido_at", null)
    .eq("de_entrenador", !soyEntrenador);
  const cuenta: Record<string, number> = {};
  for (const m of (data as { cliente_id: string }[]) ?? []) cuenta[m.cliente_id] = (cuenta[m.cliente_id] ?? 0) + 1;
  return cuenta;
}

/** Último mensaje de cada conversación (para la bandeja del entrenador). */
export async function ultimosMensajes(): Promise<Record<string, Mensaje>> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("mensajes")
    .select("id, cliente_id, de_entrenador, texto, tema, fecha, leido_at, created_at")
    .order("created_at", { ascending: false })
    .limit(1000);
  const ultimo: Record<string, Mensaje> = {};
  for (const m of (data as Mensaje[]) ?? []) ultimo[m.cliente_id] ??= m;
  return ultimo;
}

/** Marca como leído lo que ha escrito la otra parte en esta conversación. */
export async function marcarLeidos(clienteId: string) {
  const supabase = await crearClienteServidor();
  await supabase.rpc("marcar_mensajes_leidos", { p_cliente: clienteId });
}
