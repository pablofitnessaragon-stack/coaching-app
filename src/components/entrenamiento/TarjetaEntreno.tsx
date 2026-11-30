import Link from "next/link";
import { NOMBRE_TIPO, resumenSesion, type TipoSesion } from "@/lib/entrenamiento/rutina";
import type { EntrenoFila } from "@/lib/entrenamiento/datos";

export const COLOR_TIPO: Record<TipoSesion, string> = {
  fuerza: "border-l-marca-600",
  cardio: "border-l-sky-500",
  mixto: "border-l-orange-500",
};

export const CARAS = ["", "😫", "😕", "😐", "🙂", "💪"];

/** Resumen de un entreno en la vista de la semana. */
export default function TarjetaEntreno({ e, href }: { e: EntrenoFila; href: string }) {
  const r = resumenSesion(e.ejercicios);
  const hechos = e.hechos.length;
  return (
    <Link
      href={href}
      className={`block rounded-lg border border-l-4 border-slate-200 bg-white p-2 text-left hover:border-marca-500 ${COLOR_TIPO[e.tipo]}`}
    >
      <div className="flex items-start justify-between gap-1">
        <span className="text-sm font-semibold leading-tight">{e.titulo}</span>
        {e.completado_en && <span title="Hecho" className="text-ok-700">✓</span>}
      </div>
      <div className="mt-0.5 text-xs text-slate-500">
        {NOMBRE_TIPO[e.tipo]} · ≈ {r.duracionMin} min
      </div>
      {(hechos > 0 || e.sensacion || e.comentario_cliente) && (
        <div className="mt-1 text-xs text-slate-600">
          {hechos}/{e.ejercicios.length} hechos {e.sensacion ? CARAS[e.sensacion] : ""}
          {e.comentario_cliente && <span className="ml-1" title={e.comentario_cliente}>💬</span>}
        </div>
      )}
    </Link>
  );
}
