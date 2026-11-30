"use client";

import { useState, useTransition } from "react";
import type { Ejercicio } from "@/lib/entrenamiento/biblioteca";
import { MODALIDADES_CARDIO, ZONAS, fotosCardio, resumenSesion, textoBloque } from "@/lib/entrenamiento/rutina";
import type { EntrenoFila } from "@/lib/entrenamiento/datos";
import { registrarEntreno } from "@/app/(app)/portal/entrenamiento/acciones";
import AnimacionEjercicio from "./AnimacionEjercicio";
import FichaEjercicio from "./FichaEjercicio";
import Modal from "./Modal";
import { CARAS } from "./TarjetaEntreno";

const TEXTO_CARAS = ["", "Muy duro", "Costó", "Normal", "Bien", "Genial"];

/**
 * Entreno del día visto por el cliente: cada ejercicio con su foto animada,
 * series y repeticiones, y una casilla para marcarlo. Al final, cómo se ha
 * sentido y un comentario para el entrenador.
 */
export default function SesionCliente({ entreno, ejercicios }: { entreno: EntrenoFila; ejercicios: Record<string, Ejercicio> }) {
  const [hechos, setHechos] = useState<number[]>(entreno.hechos);
  const [sensacion, setSensacion] = useState<number | null>(entreno.sensacion);
  const [comentario, setComentario] = useState(entreno.comentario_cliente ?? "");
  const [terminado, setTerminado] = useState(Boolean(entreno.completado_en));
  const [abierto, setAbierto] = useState<Ejercicio | null>(null);
  const [aviso, setAviso] = useState<{ texto: string; error: boolean } | null>(null);
  const [guardando, empezar] = useTransition();
  const r = resumenSesion(entreno.ejercicios);

  const guardar = (cambios: Partial<{ hechos: number[]; terminado: boolean }> = {}) => {
    const datos = { hechos, sensacion, comentario, terminado, ...cambios };
    empezar(async () => {
      const res = await registrarEntreno(entreno.id, datos);
      setAviso(res.error ? { texto: res.error, error: true } : { texto: cambios.terminado ? "¡Entreno terminado! Tu entrenador lo verá." : "Guardado", error: false });
    });
  };
  const alternar = (i: number) => {
    const nuevos = hechos.includes(i) ? hechos.filter((x) => x !== i) : [...hechos, i];
    setHechos(nuevos);
    guardar({ hechos: nuevos });
  };

  return (
    <article className="space-y-3">
      <header className="tarjeta space-y-2">
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-lg font-bold">{entreno.titulo}</h2>
          {terminado && <span className="rounded-full bg-ok-100 px-2 py-0.5 text-xs font-bold text-ok-700">✓ Hecho</span>}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
          {r.ejercicios > 0 && <span>🏋️ {r.ejercicios} ejercicios</span>}
          {r.minutosCardio > 0 && <span>🏃 {r.minutosCardio} min cardio</span>}
          <span>⏱️ ≈ {r.duracionMin} min</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full degradado-marca transition-all" style={{ width: `${(hechos.length / Math.max(1, entreno.ejercicios.length)) * 100}%` }} />
        </div>
        <p className="text-xs text-slate-500">{hechos.length} de {entreno.ejercicios.length} completados</p>
        {entreno.notas && <p className="rounded-lg bg-slate-50 p-2 text-sm">📝 {entreno.notas}</p>}
      </header>

      <ol className="space-y-3">
        {entreno.ejercicios.map((b, i) => {
          const hecho = hechos.includes(i);
          const ej = b.tipo === "fuerza" ? ejercicios[b.ejercicio] : undefined;
          return (
            <li key={i} className={`tarjeta overflow-hidden p-0 sm:p-0 ${hecho ? "opacity-70" : ""}`}>
              <div className="sm:flex">
                <button type="button" className="block w-full sm:w-56 sm:shrink-0" onClick={() => ej && setAbierto(ej)} disabled={!ej} aria-label={`Ver cómo se hace ${b.nombre}`}>
                  {b.tipo === "fuerza" ? (
                    <AnimacionEjercicio ejercicio={ej} texto={b.nombre} className="aspect-[3/2] w-full" />
                  ) : (
                    <AnimacionEjercicio imagenes={fotosCardio(b.modalidad)} texto={MODALIDADES_CARDIO[b.modalidad].texto} className="aspect-[3/2] w-full" />
                  )}
                </button>
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        {i + 1} · {b.tipo === "fuerza" ? "Fuerza" : "Cardio"}
                        {b.tipo === "fuerza" && b.superserie && <span className="ml-1 text-marca-700">· Superserie {b.superserie}</span>}
                      </div>
                      <h3 className="font-semibold leading-tight">{b.nombre}</h3>
                    </div>
                    <label className="flex cursor-pointer flex-col items-center gap-0.5 text-xs text-slate-500">
                      <input type="checkbox" className="h-7 w-7 accent-green-600" checked={hecho} onChange={() => alternar(i)} />
                      Hecho
                    </label>
                  </div>
                  <p className="text-lg font-bold">{textoBloque(b)}</p>
                  {b.tipo === "cardio" && b.zona && <p className="text-xs text-slate-500">{ZONAS[b.zona as keyof typeof ZONAS].detalle}</p>}
                  {b.notas && <p className="text-sm text-slate-600">💡 {b.notas}</p>}
                  {ej && ej.pasos.length > 0 && (
                    <button type="button" className="self-start text-sm font-semibold text-marca-700 hover:underline" onClick={() => setAbierto(ej)}>
                      Cómo se hace →
                    </button>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <section className="tarjeta space-y-3">
        <h3 className="subtitulo">¿Qué tal ha ido?</h3>
        <div className="grid grid-cols-5 gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setSensacion(sensacion === n ? null : n)}
              className={`flex flex-col items-center rounded-xl border p-2 text-xs ${sensacion === n ? "border-marca-600 bg-marca-50 font-semibold" : "border-slate-200"}`}
            >
              <span className="text-2xl">{CARAS[n]}</span>
              {TEXTO_CARAS[n]}
            </button>
          ))}
        </div>
        <textarea
          className="campo"
          rows={3}
          maxLength={1000}
          value={comentario}
          onChange={(e) => setComentario(e.target.value)}
          placeholder="Comentario para tu entrenador: pesos que has usado, molestias, dudas…"
        />
        <div className="flex flex-wrap items-center gap-3">
          {terminado ? (
            <button type="button" className="boton-sec" disabled={guardando} onClick={() => guardar()}>Guardar cambios</button>
          ) : (
            <button type="button" className="boton flex-1" disabled={guardando} onClick={() => { setTerminado(true); guardar({ terminado: true }); }}>
              {guardando ? "Guardando…" : "Terminar entreno"}
            </button>
          )}
          {aviso && <span className={`text-sm ${aviso.error ? "text-red-600" : "text-ok-700"}`} role="status">{aviso.texto}</span>}
        </div>
      </section>

      {abierto && (
        <Modal titulo={abierto.nombre} onCerrar={() => setAbierto(null)}>
          <FichaEjercicio ejercicio={abierto} />
        </Modal>
      )}
    </article>
  );
}
