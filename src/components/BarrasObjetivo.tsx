import type { FilaComparacion } from "@/lib/nutrition/diario";
import { fmtNum } from "./ui";

const COLOR: Record<FilaComparacion["estado"], string> = {
  ok: "bg-ok-700",
  falta: "bg-amber-400",
  pasado: "bg-amber-500",
};

/**
 * Barras de progreso de lo comido frente al objetivo del día.
 * Verde si cuadra (±10 %), ámbar si falta o se pasa.
 */
export default function BarrasObjetivo({ filas, diaAcabado = false }: { filas: FilaComparacion[]; diaAcabado?: boolean }) {
  return (
    <div className="space-y-3">
      {filas.map((f) => {
        const ancho = Math.min(100, f.pct);
        const resto = f.objetivo - f.consumido;
        return (
          <div key={f.clave}>
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="font-medium">{f.nombre}</span>
              <span>
                <b>{fmtNum(f.consumido)}</b>
                <span className="text-slate-500"> / {fmtNum(f.objetivo)} {f.unidad}</span>
              </span>
            </div>
            <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={f.pct} aria-valuemin={0} aria-valuemax={100} aria-label={f.nombre}>
              <div
                className={`h-full rounded-full ${f.estado === "falta" && !diaAcabado ? "bg-slate-400" : COLOR[f.estado]}`}
                style={{ width: `${ancho}%` }}
              />
            </div>
            <div className="mt-0.5 text-xs text-slate-500">
              {f.estado === "ok" && <span className="text-ok-700">✓ Cuadra ({f.pct} %)</span>}
              {f.estado === "falta" && <>Faltan {fmtNum(resto, 0)} {f.unidad} ({f.pct} %)</>}
              {f.estado === "pasado" && <span className="text-amber-700">Te has pasado {fmtNum(-resto, 0)} {f.unidad} ({f.pct} %)</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
