/**
 * Biblioteca de ejercicios: tipos, nombres en español y búsqueda.
 *
 * Hay dos clases de ejercicios:
 *   * Los de la biblioteca común (EJERCICIOS_BASE), con fotos. Su id es un
 *     texto como "sentadilla-con-barra".
 *   * Los que crea el entrenador (tabla ejercicios_propios). Su id lleva
 *     delante "p:" para distinguirlos: "p:<uuid>".
 */
import { EJERCICIOS_BASE } from "./biblioteca-datos";

export const GRUPOS = {
  pecho: "Pecho",
  espalda: "Espalda",
  hombro: "Hombro",
  biceps: "Bíceps",
  triceps: "Tríceps",
  cuadriceps: "Cuádriceps",
  femoral: "Femoral",
  gluteo: "Glúteo",
  gemelo: "Gemelo",
  abdomen: "Abdomen",
  antebrazo: "Antebrazo",
  cuerpo_entero: "Cuerpo entero",
  cardio: "Cardio",
} as const;
export type Grupo = keyof typeof GRUPOS;

export const EQUIPOS = {
  barra: "Barra",
  barra_z: "Barra Z",
  mancuernas: "Mancuernas",
  polea: "Polea",
  maquina: "Máquina",
  multipower: "Multipower",
  kettlebell: "Kettlebell",
  goma: "Goma elástica",
  peso_corporal: "Peso corporal",
  balon_medicinal: "Balón medicinal",
  fitball: "Fitball",
  otro: "Otro",
} as const;
export type Equipo = keyof typeof EQUIPOS;

export interface EjercicioBase {
  id: string;
  nombre: string;
  grupo: Grupo;
  equipo: Equipo;
  nivel: "principiante" | "intermedio" | "avanzado";
  musculos: string[];
  secundarios: string[];
  pasos: string[];
}

/** Fila de la tabla ejercicios_propios. */
export interface EjercicioPropioFila {
  id: string;
  nombre: string;
  grupo: Grupo;
  equipo: Equipo;
  pasos: string[];
  video_url: string | null;
}

/** Forma común para pantallas: da igual si es de la biblioteca o propio. */
export interface Ejercicio {
  id: string;
  nombre: string;
  grupo: Grupo;
  equipo: Equipo;
  pasos: string[];
  musculos: string[];
  /** Fotos inicio/fin del movimiento (solo los de la biblioteca). */
  imagenes: [string, string] | null;
  videoUrl: string | null;
  propio: boolean;
}

export const PREFIJO_PROPIO = "p:";

export function desdeBase(e: EjercicioBase): Ejercicio {
  return {
    id: e.id,
    nombre: e.nombre,
    grupo: e.grupo,
    equipo: e.equipo,
    pasos: e.pasos,
    musculos: [...e.musculos, ...e.secundarios],
    imagenes: [`/ejercicios/${e.id}/0.jpg`, `/ejercicios/${e.id}/1.jpg`],
    videoUrl: null,
    propio: false,
  };
}

export function desdePropio(e: EjercicioPropioFila): Ejercicio {
  return {
    id: PREFIJO_PROPIO + e.id,
    nombre: e.nombre,
    grupo: e.grupo,
    equipo: e.equipo,
    pasos: e.pasos ?? [],
    musculos: [],
    imagenes: null,
    videoUrl: e.video_url,
    propio: true,
  };
}

/** Toda la biblioteca: primero los propios del entrenador y luego la común. */
export function bibliotecaCompleta(propios: EjercicioPropioFila[] = []): Ejercicio[] {
  return [...propios.map(desdePropio), ...EJERCICIOS_BASE.map(desdeBase)];
}

/** Mapa id → ejercicio, para pintar rutinas rápido. */
export function indiceEjercicios(propios: EjercicioPropioFila[] = []): Map<string, Ejercicio> {
  return new Map(bibliotecaCompleta(propios).map((e) => [e.id, e]));
}

/** Quita tildes y pasa a minúsculas para buscar sin preocuparse de cómo se escribe. */
export const normalizar = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/**
 * Busca por nombre, músculo o material. Todas las palabras tienen que
 * aparecer ("press manc" encuentra "Press de banca con mancuernas").
 */
export function buscarEjercicios(lista: Ejercicio[], texto: string, grupo?: Grupo | null): Ejercicio[] {
  const palabras = normalizar(texto).split(/\s+/).filter(Boolean);
  return lista.filter((e) => {
    if (grupo && e.grupo !== grupo) return false;
    if (palabras.length === 0) return true;
    const pajar = normalizar([e.nombre, GRUPOS[e.grupo], EQUIPOS[e.equipo], ...e.musculos].join(" "));
    return palabras.every((p) => pajar.includes(p));
  });
}

/** Si el enlace es de YouTube, devuelve la dirección para incrustarlo. */
export function youtubeIncrustado(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null;
}
