import Link from "next/link";
import { obtenerPlanes } from "@/lib/datos";
import { obtenerComidas, obtenerDiasConEntreno, obtenerTiposDia, objetivosPorTipo, tipoDiaDe } from "@/lib/diario-datos";
import { hoyEnEspana, resumenPorDias, sumarDias, ultimosDias } from "@/lib/nutrition/diario";
import { NOMBRE_TIPO_DIA, type TipoDia } from "@/lib/nutrition/tipos";
import DiarioDia from "@/components/DiarioDia";
import { fmtFecha, fmtNum } from "@/components/ui";

export const metadata = { title: "Comidas" };

/**
 * Lo que ha comido el cliente según su diario: resumen de los últimos 14 días
 * frente a sus objetivos y el detalle de un día.
 */
export default async function ComidasCliente({ params, searchParams }: PageProps<"/clientes/[id]/comidas">) {
  const { id } = await params;
  const hoy = hoyEnEspana();
  const { fecha: f } = await searchParams;
  const fecha = typeof f === "string" && /^\d{4}-\d{2}-\d{2}$/.test(f) && f <= hoy ? f : hoy;

  const dias = ultimosDias(hoy, 14);
  const desde = dias.at(-1)!;
  const [[plan], comidas, tipos, conEntreno] = await Promise.all([
    obtenerPlanes([id], true),
    obtenerComidas(id, desde, hoy),
    obtenerTiposDia(id, desde, hoy),
    obtenerDiasConEntreno(id, desde, sumarDias(hoy, 6)),
  ]);
  const objetivosDia = plan?.objetivos_dia ?? [];
  const disponibles = objetivosDia.map((o) => o.tipo_dia);
  // Tipo de cada día con la misma regla que ve el cliente
  const tiposCompletos: Record<string, TipoDia> = {};
  for (const d of dias) {
    const t = tipoDiaDe(d, tipos, conEntreno, disponibles);
    if (t) tiposCompletos[d] = t;
  }
  const resumen = resumenPorDias(dias, comidas, tiposCompletos, objetivosPorTipo(objetivosDia), null);
  const conRegistro = resumen.filter((r) => r.registros > 0);
  const base = `/clientes/${id}/comidas`;

  return (
    <div className="space-y-4">
      <section className="tarjeta space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="subtitulo">Últimos 14 días</h2>
          <span className="text-sm text-slate-500">Ha apuntado comidas {conRegistro.length} de 14 días</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="py-2 font-medium">Día</th>
                <th className="py-2 font-medium">Tipo</th>
                <th className="py-2 text-right font-medium">kcal</th>
                <th className="py-2 text-right font-medium">% objetivo</th>
                <th className="py-2 text-right font-medium">Proteína</th>
                <th className="py-2 text-right font-medium">Carbos</th>
                <th className="py-2 text-right font-medium">Grasa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {resumen.map((r) => (
                <tr key={r.fecha} className={r.fecha === fecha ? "bg-slate-50" : ""}>
                  <td className="py-2">
                    <Link href={`${base}?fecha=${r.fecha}`} className="hover:underline">
                      {fmtFecha(r.fecha, { weekday: "short", day: "numeric", month: "short" })}
                    </Link>
                  </td>
                  <td className="py-2 text-slate-500">{r.tipoDia && r.registros > 0 ? NOMBRE_TIPO_DIA[r.tipoDia].replace("Día de ", "") : "—"}</td>
                  {r.registros === 0 ? (
                    <td colSpan={5} className="py-2 text-right text-slate-400">sin apuntar</td>
                  ) : (
                    <>
                      <td className="py-2 text-right font-semibold">{fmtNum(r.total.kcal)}</td>
                      <td className="py-2 text-right"><Porcentaje pct={r.pctKcal} /></td>
                      <td className="py-2 text-right">{fmtNum(r.total.proteina_g)}{r.objetivo && <span className="text-slate-400"> / {fmtNum(r.objetivo.proteina_g)}</span>}</td>
                      <td className="py-2 text-right">{fmtNum(r.total.carbohidratos_g)}{r.objetivo && <span className="text-slate-400"> / {fmtNum(r.objetivo.carbohidratos_g)}</span>}</td>
                      <td className="py-2 text-right">{fmtNum(r.total.grasa_g)}{r.objetivo && <span className="text-slate-400"> / {fmtNum(r.objetivo.grasa_g)}</span>}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="ayuda">Pulsa un día para ver el detalle. Verde: entre el 90 y el 110 % de las kcal objetivo.</p>
      </section>

      <div className="mx-auto max-w-2xl">
        <DiarioDia clienteId={id} fecha={fecha} objetivos={objetivosDia} rutaBase={base} vistaEntrenador />
      </div>
    </div>
  );
}

function Porcentaje({ pct }: { pct: number | null }) {
  if (pct == null) return <>—</>;
  const ok = pct >= 90 && pct <= 110;
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${ok ? "bg-ok-100 text-ok-700" : "bg-amber-100 text-amber-800"}`}>{pct} %</span>;
}
