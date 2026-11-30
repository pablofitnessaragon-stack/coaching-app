import Link from "next/link";
import { obtenerPlantillas } from "@/lib/entrenamiento/datos";
import { NOMBRE_TIPO, resumenSesion } from "@/lib/entrenamiento/rutina";
import { cargarPlantillasEjemplo } from "../acciones";

export const metadata = { title: "Plantillas de entrenamiento" };

export default async function PaginaPlantillas() {
  const plantillas = await obtenerPlantillas();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-500">Monta un entreno una vez y úsalo con todos los clientes que quieras.</p>
        <Link href="/entrenamiento/plantillas/nueva" className="boton">+ Nueva plantilla</Link>
      </div>
      {plantillas.length === 0 ? (
        <div className="tarjeta space-y-3 text-center">
          <p className="text-slate-600">Todavía no tienes plantillas.</p>
          <form action={cargarPlantillasEjemplo}>
            <button className="boton-sec">Cargar 5 plantillas de ejemplo (Torso, Pierna, Cuerpo completo, Cardio, HIIT)</button>
          </form>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {plantillas.map((p) => {
            const r = resumenSesion(p.ejercicios);
            return (
              <li key={p.id}>
                <Link href={`/entrenamiento/plantillas/${p.id}`} className="tarjeta block h-full space-y-1 hover:border-marca-500">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-semibold">{p.titulo}</h2>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">{NOMBRE_TIPO[p.tipo]}</span>
                  </div>
                  <p className="text-sm text-slate-500">
                    {r.ejercicios > 0 && `${r.ejercicios} ejercicios · ${r.series} series · `}
                    {r.minutosCardio > 0 && `${r.minutosCardio} min cardio · `}≈ {r.duracionMin} min
                  </p>
                  <p className="line-clamp-2 text-xs text-slate-500">{p.ejercicios.map((b) => b.nombre).join(" · ")}</p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
