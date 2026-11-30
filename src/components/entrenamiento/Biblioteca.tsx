"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import {
  EQUIPOS,
  GRUPOS,
  PREFIJO_PROPIO,
  bibliotecaCompleta,
  type Ejercicio,
  type EjercicioPropioFila,
} from "@/lib/entrenamiento/biblioteca";
import { borrarEjercicioPropio, crearEjercicioPropio } from "@/app/(app)/entrenamiento/acciones";
import BuscadorEjercicios from "./BuscadorEjercicios";
import FichaEjercicio from "./FichaEjercicio";
import Modal from "./Modal";

/** Pantalla "Ejercicios" del entrenador: ver la biblioteca y crear los suyos. */
export default function Biblioteca({ propios }: { propios: EjercicioPropioFila[] }) {
  const todos = useMemo(() => bibliotecaCompleta(propios), [propios]);
  const [abierto, setAbierto] = useState<Ejercicio | null>(null);
  const [creando, setCreando] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-500">Toca un ejercicio para ver cómo se hace.</p>
        <button type="button" className="boton" onClick={() => setCreando(true)}>+ Crear ejercicio propio</button>
      </div>
      <BuscadorEjercicios ejercicios={todos} onElegir={setAbierto} />

      {abierto && (
        <Modal titulo={abierto.nombre} onCerrar={() => setAbierto(null)}>
          <FichaEjercicio ejercicio={abierto} />
          {abierto.propio && (
            <form
              className="mt-4 border-t border-slate-200 pt-3"
              action={async () => {
                await borrarEjercicioPropio(abierto.id.slice(PREFIJO_PROPIO.length));
                setAbierto(null);
              }}
            >
              <button className="text-sm font-semibold text-red-600 hover:underline">Borrar este ejercicio</button>
              <p className="ayuda">Los entrenos que ya lo usan lo seguirán mostrando con su nombre.</p>
            </form>
          )}
        </Modal>
      )}
      {creando && (
        <Modal titulo="Nuevo ejercicio propio" onCerrar={() => setCreando(false)}>
          <FormEjercicioPropio onHecho={() => setCreando(false)} />
        </Modal>
      )}
    </div>
  );
}

function FormEjercicioPropio({ onHecho }: { onHecho: () => void }) {
  const [estado, enviar, enviando] = useActionState(crearEjercicioPropio, {});
  const hecho = useRef(onHecho);
  useEffect(() => {
    if (estado.ok) hecho.current();
  }, [estado]);
  return (
    <form action={enviar} className="space-y-3">
      <div>
        <label className="etiqueta" htmlFor="nombre">Nombre</label>
        <input className="campo" id="nombre" name="nombre" required placeholder="p. ej. Sentadilla con pausa" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="etiqueta" htmlFor="grupo">Grupo muscular</label>
          <select className="campo" id="grupo" name="grupo" defaultValue="cuadriceps">
            {Object.entries(GRUPOS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className="etiqueta" htmlFor="equipo">Material</label>
          <select className="campo" id="equipo" name="equipo" defaultValue="barra">
            {Object.entries(EQUIPOS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="etiqueta" htmlFor="pasos">Cómo se hace (un paso por línea)</label>
        <textarea className="campo" id="pasos" name="pasos" rows={4} placeholder={"Baja en 3 segundos.\nPausa de 2 s abajo.\nSube rápido."} />
      </div>
      <div>
        <label className="etiqueta" htmlFor="video_url">Enlace a un vídeo (opcional)</label>
        <input className="campo" id="video_url" name="video_url" type="url" placeholder="https://www.youtube.com/watch?v=…" />
        <p className="ayuda mt-1">Si es de YouTube, el cliente lo verá dentro de la app. Puedes subir tus propios vídeos a YouTube como «no listados».</p>
      </div>
      {estado.error && <p className="text-sm text-red-600">{estado.error}</p>}
      <button className="boton w-full" disabled={enviando}>{enviando ? "Guardando…" : "Guardar ejercicio"}</button>
    </form>
  );
}
