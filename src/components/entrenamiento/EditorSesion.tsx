"use client";

import { useActionState, useMemo, useState, type ReactNode } from "react";
import { bibliotecaCompleta, type Ejercicio, type EjercicioPropioFila } from "@/lib/entrenamiento/biblioteca";
import {
  MODALIDADES_CARDIO,
  ZONAS,
  esquemaSesion,
  fotosCardio,
  resumenSesion,
  textoDescanso,
  type Bloque,
  type ModalidadCardio,
  type Sesion,
} from "@/lib/entrenamiento/rutina";
import type { EstadoEntreno } from "@/app/(app)/entrenamiento/acciones";
import AnimacionEjercicio from "./AnimacionEjercicio";
import BuscadorEjercicios from "./BuscadorEjercicios";
import Modal from "./Modal";

// Mientras se edita, los números van como texto (para poder escribir "7,5").
type FuerzaE = { k: number; tipo: "fuerza"; ejercicio: string; nombre: string; series: string; reps: string; carga: string; descanso_s: string; notas: string; superserie: string };
type CardioE = { k: number; tipo: "cardio"; modalidad: ModalidadCardio; nombre: string; minutos: string; distancia_km: string; zona: string; detalle: string; notas: string };
type BloqueE = FuerzaE | CardioE;

let contador = 0;
const nuevaClave = () => ++contador;
const t = (n: number | null | undefined) => (n == null ? "" : String(n).replace(".", ","));

function aEditable(b: Bloque): BloqueE {
  if (b.tipo === "fuerza")
    return { ...b, k: nuevaClave(), series: String(b.series), descanso_s: t(b.descanso_s) };
  return { ...b, k: nuevaClave(), minutos: t(b.minutos), distancia_km: t(b.distancia_km), zona: t(b.zona) };
}

/** Quita la clave interna antes de enviar. */
function sinClave(b: BloqueE) {
  const copia: Partial<BloqueE> = { ...b };
  delete copia.k;
  return copia;
}

const DESCANSOS = [0, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300];

export interface PlantillaParaCargar {
  id: string;
  titulo: string;
  notas: string;
  ejercicios: Bloque[];
}

/**
 * Editor de una sesión de entrenamiento (sirve para plantillas y para el
 * entreno de un día de un cliente). Manda la sesión en JSON a la acción.
 */
export default function EditorSesion({
  inicial,
  propios,
  accion,
  ocultos = {},
  plantillas,
  textoGuardar = "Guardar",
  cabecera,
  pie,
}: {
  inicial: Sesion;
  propios: EjercicioPropioFila[];
  accion: (e: EstadoEntreno, fd: FormData) => Promise<EstadoEntreno>;
  /** Campos extra que se envían tal cual (id, cliente_id...) */
  ocultos?: Record<string, string>;
  /** Si se pasan, aparece "Cargar plantilla" */
  plantillas?: PlantillaParaCargar[];
  textoGuardar?: string;
  /** Campos extra arriba (fecha, repetir...) dentro del formulario */
  cabecera?: ReactNode;
  pie?: ReactNode;
}) {
  const [estado, enviar, enviando] = useActionState(accion, {});
  const [titulo, setTitulo] = useState(inicial.titulo);
  const [notas, setNotas] = useState(inicial.notas);
  const [bloques, setBloques] = useState<BloqueE[]>(() => inicial.ejercicios.map(aEditable));
  const [buscando, setBuscando] = useState(false);
  const [anadidos, setAnadidos] = useState(0);
  const todos = useMemo(() => bibliotecaCompleta(propios), [propios]);
  const indice = useMemo(() => new Map(todos.map((e) => [e.id, e])), [todos]);

  const sesion = { titulo, notas, ejercicios: bloques.map(sinClave) };
  const valida = esquemaSesion.safeParse(sesion);
  const resumen = valida.success ? resumenSesion(valida.data.ejercicios) : null;

  const cambiar = (k: number, cambios: Partial<FuerzaE> | Partial<CardioE>) =>
    setBloques((bs) => bs.map((b) => (b.k === k ? ({ ...b, ...cambios } as BloqueE) : b)));
  const mover = (i: number, d: -1 | 1) =>
    setBloques((bs) => {
      const j = i + d;
      if (j < 0 || j >= bs.length) return bs;
      const r = [...bs];
      [r[i], r[j]] = [r[j], r[i]];
      return r;
    });
  const duplicar = (i: number) => setBloques((bs) => [...bs.slice(0, i + 1), { ...bs[i], k: nuevaClave() }, ...bs.slice(i + 1)]);
  const quitar = (k: number) => setBloques((bs) => bs.filter((b) => b.k !== k));

  const anadirEjercicio = (e: Ejercicio) => {
    if (e.grupo === "cardio") {
      const modalidad = (Object.entries(MODALIDADES_CARDIO).find(([, m]) => m.imagen === e.id)?.[0] ?? "otro") as ModalidadCardio;
      setBloques((bs) => [...bs, { k: nuevaClave(), tipo: "cardio", modalidad, nombre: e.nombre, minutos: "30", distancia_km: "", zona: "2", detalle: "", notas: "" }]);
    } else {
      setBloques((bs) => [
        ...bs,
        { k: nuevaClave(), tipo: "fuerza", ejercicio: e.id, nombre: e.nombre, series: "3", reps: "10-12", carga: "", descanso_s: "90", notas: "", superserie: "" },
      ]);
    }
    setAnadidos((n) => n + 1);
  };
  const anadirCardio = () =>
    setBloques((bs) => [...bs, { k: nuevaClave(), tipo: "cardio", modalidad: "bici", nombre: "Bici", minutos: "30", distancia_km: "", zona: "2", detalle: "", notas: "" }]);

  const cargarPlantilla = (id: string) => {
    const p = plantillas?.find((x) => x.id === id);
    if (!p) return;
    if (bloques.length && !window.confirm(`¿Cambiar lo que hay por la plantilla «${p.titulo}»?`)) return;
    setTitulo(p.titulo);
    setNotas(p.notas);
    setBloques(p.ejercicios.map(aEditable));
  };

  return (
    <form action={enviar} className="space-y-4">
      {Object.entries(ocultos).map(([n, v]) => <input key={n} type="hidden" name={n} value={v} />)}
      <input type="hidden" name="sesion" value={JSON.stringify(sesion)} />

      <section className="tarjeta space-y-3">
        {plantillas && plantillas.length > 0 && (
          <div>
            <label className="etiqueta" htmlFor="plantilla">Empezar desde una plantilla</label>
            <select className="campo" id="plantilla" value="" onChange={(e) => cargarPlantilla(e.target.value)}>
              <option value="">Elegir plantilla…</option>
              {plantillas.map((p) => <option key={p.id} value={p.id}>{p.titulo}</option>)}
            </select>
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <div>
            <label className="etiqueta" htmlFor="titulo">Nombre del entreno</label>
            <input className="campo" id="titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="p. ej. Pierna A, Cardio suave…" required />
          </div>
          {cabecera}
        </div>
        <div>
          <label className="etiqueta" htmlFor="notas">Indicaciones generales (opcional)</label>
          <textarea className="campo" id="notas" rows={2} value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Calentamiento, técnica, cómo ajustar el peso…" />
        </div>
      </section>

      <ol className="space-y-3">
        {bloques.map((b, i) => (
          <li key={b.k} className="tarjeta space-y-3">
            <div className="flex items-start gap-3">
              {b.tipo === "fuerza" ? (
                <AnimacionEjercicio ejercicio={indice.get(b.ejercicio)} texto={b.nombre} className="aspect-[3/2] w-24 shrink-0 rounded-lg sm:w-32" />
              ) : (
                <AnimacionEjercicio
                  imagenes={fotosCardio(b.modalidad)}
                  texto={MODALIDADES_CARDIO[b.modalidad].texto}
                  className="aspect-[3/2] w-24 shrink-0 rounded-lg sm:w-32"
                />
              )}
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {i + 1}. {b.tipo === "fuerza" ? "Fuerza" : "Cardio"}
                  {b.tipo === "fuerza" && b.superserie && <span className="ml-1 text-marca-700">· Superserie {b.superserie}</span>}
                </div>
                {b.tipo === "fuerza" ? (
                  <div className="font-semibold leading-tight">{b.nombre}</div>
                ) : (
                  <input className="campo mt-1" value={b.nombre} onChange={(e) => cambiar(b.k, { nombre: e.target.value })} aria-label="Nombre del bloque de cardio" />
                )}
              </div>
              <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
                <BotonIcono titulo="Subir" onClick={() => mover(i, -1)} disabled={i === 0}>↑</BotonIcono>
                <BotonIcono titulo="Bajar" onClick={() => mover(i, 1)} disabled={i === bloques.length - 1}>↓</BotonIcono>
                <BotonIcono titulo="Duplicar" onClick={() => duplicar(i)}>⧉</BotonIcono>
                <BotonIcono titulo="Quitar" onClick={() => quitar(b.k)}>✕</BotonIcono>
              </div>
            </div>

            {b.tipo === "fuerza" ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                <Campo etiqueta="Series">
                  <input className="campo" inputMode="numeric" value={b.series} onChange={(e) => cambiar(b.k, { series: e.target.value })} />
                </Campo>
                <Campo etiqueta="Repeticiones">
                  <input className="campo" value={b.reps} onChange={(e) => cambiar(b.k, { reps: e.target.value })} placeholder="8-12" />
                </Campo>
                <Campo etiqueta="Carga">
                  <input className="campo" value={b.carga} onChange={(e) => cambiar(b.k, { carga: e.target.value })} placeholder="60 kg / RPE 8" />
                </Campo>
                <Campo etiqueta="Descanso">
                  <select className="campo" value={b.descanso_s} onChange={(e) => cambiar(b.k, { descanso_s: e.target.value })}>
                    <option value="">—</option>
                    {DESCANSOS.map((s) => <option key={s} value={s}>{s === 0 ? "Sin descanso" : textoDescanso(s)}</option>)}
                  </select>
                </Campo>
                <Campo etiqueta="Superserie">
                  <select className="campo" value={b.superserie} onChange={(e) => cambiar(b.k, { superserie: e.target.value })}>
                    <option value="">No</option>
                    {["A", "B", "C", "D"].map((l) => <option key={l} value={l}>{l}</option>)}
                  </select>
                </Campo>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Campo etiqueta="Actividad">
                  <select className="campo" value={b.modalidad} onChange={(e) => cambiar(b.k, { modalidad: e.target.value as ModalidadCardio })}>
                    {Object.entries(MODALIDADES_CARDIO).map(([v, m]) => <option key={v} value={v}>{m.texto}</option>)}
                  </select>
                </Campo>
                <Campo etiqueta="Minutos">
                  <input className="campo" inputMode="decimal" value={b.minutos} onChange={(e) => cambiar(b.k, { minutos: e.target.value })} placeholder="30" />
                </Campo>
                <Campo etiqueta="Distancia (km)">
                  <input className="campo" inputMode="decimal" value={b.distancia_km} onChange={(e) => cambiar(b.k, { distancia_km: e.target.value })} placeholder="opcional" />
                </Campo>
                <Campo etiqueta="Intensidad">
                  <select className="campo" value={b.zona} onChange={(e) => cambiar(b.k, { zona: e.target.value })}>
                    <option value="">—</option>
                    {Object.entries(ZONAS).map(([z, d]) => <option key={z} value={z}>{d.texto}</option>)}
                  </select>
                </Campo>
                <div className="col-span-2 sm:col-span-4">
                  <Campo etiqueta="Detalle (ritmo, pulsaciones, inclinación, intervalos…)">
                    <input className="campo" value={b.detalle} onChange={(e) => cambiar(b.k, { detalle: e.target.value })} placeholder="p. ej. 10 × (30 s fuerte + 30 s suave)" />
                  </Campo>
                </div>
              </div>
            )}
            <input
              className="campo"
              value={b.notas}
              onChange={(e) => cambiar(b.k, { notas: e.target.value })}
              placeholder="Nota para el cliente (opcional): técnica, tempo, cómo progresar…"
              aria-label="Nota del ejercicio"
            />
          </li>
        ))}
      </ol>

      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="boton-sec" onClick={() => { setAnadidos(0); setBuscando(true); }}>+ Ejercicio de fuerza</button>
        <button type="button" className="boton-sec" onClick={anadirCardio}>+ Cardio</button>
      </div>

      {pie}

      <div className="sticky bottom-0 -mx-4 border-t border-slate-200 bg-white px-4 py-3 sm:mx-0 sm:rounded-2xl sm:border">
        <div className="flex flex-wrap items-center gap-3">
          <p className="flex-1 text-sm text-slate-600">
            {resumen ? (
              <>
                {resumen.ejercicios > 0 && <>{resumen.ejercicios} ejercicios · {resumen.series} series · </>}
                {resumen.minutosCardio > 0 && <>{resumen.minutosCardio} min de cardio · </>}
                ≈ {resumen.duracionMin} min
              </>
            ) : bloques.length === 0 ? (
              "Añade ejercicios o cardio."
            ) : (
              <span className="text-amber-700">{mensajeError(valida.error?.issues[0])}</span>
            )}
          </p>
          <button className="boton" disabled={enviando || !valida.success}>{enviando ? "Guardando…" : textoGuardar}</button>
        </div>
        {estado.error && <p className="mt-2 text-sm text-red-600">{estado.error}</p>}
      </div>

      {buscando && (
        <Modal titulo={anadidos ? `Añadir ejercicios (${anadidos} añadidos)` : "Añadir ejercicios"} onCerrar={() => setBuscando(false)}>
          <BuscadorEjercicios ejercicios={todos} onElegir={anadirEjercicio} textoBoton="Añadir" compacto />
          <button type="button" className="boton sticky bottom-0 mt-3 w-full" onClick={() => setBuscando(false)}>Hecho</button>
        </Modal>
      )}
    </form>
  );
}

function mensajeError(i?: { path: PropertyKey[]; message: string }) {
  if (!i) return "";
  const n = i.path[0] === "ejercicios" && typeof i.path[1] === "number" ? `Bloque ${i.path[1] + 1}: ` : "";
  return n + (i.message.startsWith("Invalid") || i.message.startsWith("Too") ? "revisa los números" : i.message);
}

function Campo({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-500">{etiqueta}</span>
      {children}
    </label>
  );
}

function BotonIcono({ titulo, onClick, disabled, children }: { titulo: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      title={titulo}
      aria-label={titulo}
      onClick={onClick}
      disabled={disabled}
      className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-sm text-slate-600 hover:bg-slate-100 disabled:opacity-30"
    >
      {children}
    </button>
  );
}
