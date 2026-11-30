import Link from "next/link";
import { obtenerEjerciciosPropios, obtenerEntrenos } from "@/lib/entrenamiento/datos";
import { GRUPOS, indiceEjercicios } from "@/lib/entrenamiento/biblioteca";
import { DIAS_LARGOS, diasDeSemana, esFechaIso, lunesDe, seriesPorGrupo, sumarDias } from "@/lib/entrenamiento/rutina";
import TarjetaEntreno from "@/components/entrenamiento/TarjetaEntreno";
import BotonCopiarSemana from "@/components/entrenamiento/BotonCopiarSemana";
import { fmtFecha, hoyIso } from "@/components/ui";
import { copiarSemana } from "@/app/(app)/entrenamiento/acciones";

export const metadata = { title: "Entrenamiento" };

/** Semana de entrenos de un cliente (lunes a domingo). */
export default async function EntrenamientoCliente({ params, searchParams }: PageProps<"/clientes/[id]/entrenamiento">) {
  const { id } = await params;
  const { semana } = await searchParams;
  const hoy = hoyIso();
  const lunes = lunesDe(esFechaIso(semana) ? semana : hoy);
  const dias = diasDeSemana(lunes);
  const [entrenos, propios] = await Promise.all([obtenerEntrenos(id, dias[0], dias[6]), obtenerEjerciciosPropios()]);
  const base = `/clientes/${id}/entrenamiento`;

  const indice = indiceEjercicios(propios);
  const volumen = Object.entries(seriesPorGrupo(entrenos.map((e) => e.ejercicios), (x) => indice.get(x)?.grupo)).sort((a, b) => b[1] - a[1]);
  const hechos = entrenos.filter((e) => e.completado_en).length;
  const minCardio = entrenos.flatMap((e) => e.ejercicios).reduce((s, b) => s + (b.tipo === "cardio" ? (b.minutos ?? 0) : 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Link href={`${base}?semana=${sumarDias(lunes, -7)}`} className="boton-sec px-3" aria-label="Semana anterior">←</Link>
        <div className="min-w-44 text-center">
          <div className="font-semibold">
            {fmtFecha(dias[0], { day: "numeric", month: "short" })} – {fmtFecha(dias[6], { day: "numeric", month: "short", year: "numeric" })}
          </div>
          {lunes !== lunesDe(hoy) && <Link href={base} className="text-xs text-marca-700 hover:underline">Ir a esta semana</Link>}
        </div>
        <Link href={`${base}?semana=${sumarDias(lunes, 7)}`} className="boton-sec px-3" aria-label="Semana siguiente">→</Link>
        <div className="ml-auto">
          {entrenos.length > 0 && <BotonCopiarSemana accion={copiarSemana.bind(null, id, lunes)} />}
        </div>
      </div>

      <div className="grid gap-2 md:grid-cols-7">
        {dias.map((d, i) => {
          const delDia = entrenos.filter((e) => e.fecha === d);
          const esHoy = d === hoy;
          return (
            <section key={d} className={`flex flex-col gap-2 rounded-xl border p-2 ${esHoy ? "border-marca-500 bg-marca-50" : "border-slate-200 bg-white"}`}>
              <div className="flex items-baseline justify-between md:block">
                <div className="text-sm font-semibold">
                  {DIAS_LARGOS[i]} <span className="font-normal text-slate-500">{fmtFecha(d, { day: "numeric" })}</span>
                </div>
                {delDia.length === 0 && <div className="text-xs text-slate-400 md:mt-1">Descanso</div>}
              </div>
              {delDia.map((e) => <TarjetaEntreno key={e.id} e={e} href={`${base}/${e.id}`} />)}
              <Link href={`${base}/nuevo?fecha=${d}`} className="mt-auto rounded-lg border border-dashed border-slate-300 py-1.5 text-center text-xs font-semibold text-slate-500 hover:border-marca-500 hover:text-marca-700">
                + Añadir
              </Link>
            </section>
          );
        })}
      </div>

      <section className="tarjeta grid gap-3 sm:grid-cols-3">
        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Entrenos hechos</div>
          <div className="text-xl font-bold">{hechos} / {entrenos.length}</div>
        </div>
        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Cardio</div>
          <div className="text-xl font-bold">{minCardio} min</div>
        </div>
        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Series por grupo</div>
          {volumen.length === 0 ? (
            <div className="text-sm text-slate-500">—</div>
          ) : (
            <div className="mt-1 flex flex-wrap gap-1">
              {volumen.map(([g, n]) => (
                <span key={g} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                  {GRUPOS[g as keyof typeof GRUPOS] ?? g} {n}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
