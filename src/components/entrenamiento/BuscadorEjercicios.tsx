"use client";

import { useMemo, useState } from "react";
import { EQUIPOS, GRUPOS, buscarEjercicios, type Ejercicio, type Grupo } from "@/lib/entrenamiento/biblioteca";
import AnimacionEjercicio from "./AnimacionEjercicio";

/** Buscador con filtros por grupo muscular y tarjetas con la foto animada. */
export default function BuscadorEjercicios({
  ejercicios,
  onElegir,
  textoBoton,
  compacto = false,
}: {
  ejercicios: Ejercicio[];
  onElegir: (e: Ejercicio) => void;
  /** Si se pone, aparece un botón en cada tarjeta (p. ej. "Añadir") */
  textoBoton?: string;
  compacto?: boolean;
}) {
  const [texto, setTexto] = useState("");
  const [grupo, setGrupo] = useState<Grupo | null>(null);
  const lista = useMemo(() => buscarEjercicios(ejercicios, texto, grupo), [ejercicios, texto, grupo]);
  const max = compacto ? 60 : 400;

  return (
    <div className="space-y-3">
      <input
        className="campo"
        type="search"
        placeholder="Buscar: sentadilla, polea, glúteo…"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        aria-label="Buscar ejercicio"
      />
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 text-xs font-semibold sm:flex-wrap">
        <Chip activo={grupo === null} onClick={() => setGrupo(null)}>Todos</Chip>
        {(Object.keys(GRUPOS) as Grupo[]).map((g) => (
          <Chip key={g} activo={grupo === g} onClick={() => setGrupo(grupo === g ? null : g)}>
            {GRUPOS[g]}
          </Chip>
        ))}
      </div>
      <p className="ayuda">{lista.length} ejercicios</p>
      <ul className={`grid gap-3 ${compacto ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4"}`}>
        {lista.slice(0, max).map((e) => (
          <li key={e.id}>
            <button
              type="button"
              onClick={() => onElegir(e)}
              className="group flex h-full w-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-left hover:border-marca-500"
            >
              <AnimacionEjercicio ejercicio={e} className="aspect-[3/2] w-full" />
              <span className="flex flex-1 flex-col gap-1 p-2">
                <span className="text-sm font-semibold leading-tight">{e.nombre}</span>
                <span className="text-xs text-slate-500">
                  {GRUPOS[e.grupo]} · {EQUIPOS[e.equipo]}
                  {e.propio && " · Propio"}
                </span>
                {textoBoton && (
                  <span className="mt-auto pt-1 text-xs font-bold text-marca-700 group-hover:underline">+ {textoBoton}</span>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {lista.length > max && <p className="ayuda">Escribe para afinar la búsqueda ({lista.length - max} más).</p>}
      {lista.length === 0 && <p className="text-sm text-slate-500">No hay ejercicios con esa búsqueda.</p>}
    </div>
  );
}

function Chip({ activo, onClick, children }: { activo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`whitespace-nowrap rounded-full border px-3 py-1 ${activo ? "border-marca-600 bg-marca-600 text-white" : "border-slate-300 text-slate-600 hover:bg-slate-100"}`}
    >
      {children}
    </button>
  );
}
