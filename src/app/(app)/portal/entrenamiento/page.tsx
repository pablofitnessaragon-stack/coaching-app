import Link from "next/link";
import { redirect } from "next/navigation";
import { usuarioActual } from "@/lib/auth";
import { listarClientes } from "@/lib/datos";
import { obtenerEjerciciosPropios, obtenerEntrenos } from "@/lib/entrenamiento/datos";
import { indiceEjercicios, type Ejercicio } from "@/lib/entrenamiento/biblioteca";
import { DIAS_CORTOS, DIAS_LARGOS, diasDeSemana, esFechaIso, lunesDe, sumarDias } from "@/lib/entrenamiento/rutina";
import SesionCliente from "@/components/entrenamiento/SesionCliente";
import { COLOR_TIPO } from "@/components/entrenamiento/TarjetaEntreno";
import { fmtFecha, hoyIso } from "@/components/ui";

export const metadata = { title: "Mi entrenamiento" };

/** Portal del cliente: su semana de entrenos y el entreno del día elegido. */
export default async function MiEntrenamiento({ searchParams }: PageProps<"/portal/entrenamiento">) {
  const u = await usuarioActual();
  if (u.rol === "entrenador") redirect("/entrenamiento");
  const [ficha] = await listarClientes();
  if (!ficha) redirect("/portal");

  const { dia: d } = await searchParams;
  const hoy = hoyIso();
  const dia = esFechaIso(d) ? d : hoy;
  const dias = diasDeSemana(dia);
  const [entrenos, propios] = await Promise.all([obtenerEntrenos(ficha.id, dias[0], dias[6]), obtenerEjerciciosPropios()]);
  const delDia = entrenos.filter((e) => e.fecha === dia);

  // Solo los ejercicios que salen hoy, para no mandar toda la biblioteca
  const indice = indiceEjercicios(propios);
  const usados: Record<string, Ejercicio> = {};
  for (const e of delDia) for (const b of e.ejercicios) if (b.tipo === "fuerza" && indice.has(b.ejercicio)) usados[b.ejercicio] = indice.get(b.ejercicio)!;

  const enlace = (x: string) => `/portal/entrenamiento?dia=${x}`;
  const indiceDia = dias.indexOf(dia);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center gap-2">
        <Link href={enlace(sumarDias(lunesDe(dia), -7))} className="boton-sec px-3" aria-label="Semana anterior">←</Link>
        <h1 className="titulo flex-1 text-center">
          {dia === hoy ? "Hoy" : DIAS_LARGOS[indiceDia]}
          <span className="block text-sm font-normal text-slate-500">{fmtFecha(dia, { weekday: "long", day: "numeric", month: "long" })}</span>
        </h1>
        <Link href={enlace(sumarDias(lunesDe(dia), 7))} className="boton-sec px-3" aria-label="Semana siguiente">→</Link>
      </div>

      <nav className="grid grid-cols-7 gap-1" aria-label="Días de la semana">
        {dias.map((x, i) => {
          const es = entrenos.filter((e) => e.fecha === x);
          const hecho = es.length > 0 && es.every((e) => e.completado_en);
          const activo = x === dia;
          return (
            <Link
              key={x}
              href={enlace(x)}
              className={`flex flex-col items-center rounded-xl border py-2 text-sm ${activo ? "border-marca-600 bg-marca-600 text-white" : x === hoy ? "border-marca-500" : "border-slate-200 bg-white"}`}
            >
              <span className="text-xs font-semibold">{DIAS_CORTOS[i]}</span>
              <span className="text-lg font-bold leading-tight">{fmtFecha(x, { day: "numeric" })}</span>
              <span className="mt-0.5 flex h-3 items-center gap-0.5">
                {hecho ? (
                  <span className={activo ? "text-white" : "text-ok-700"}>✓</span>
                ) : (
                  es.map((e) => <span key={e.id} className={`h-1.5 w-1.5 rounded-full ${e.tipo === "cardio" ? "bg-sky-500" : e.tipo === "mixto" ? "bg-orange-500" : activo ? "bg-white" : "bg-marca-600"}`} />)
                )}
              </span>
            </Link>
          );
        })}
      </nav>

      {delDia.length === 0 ? (
        <div className="tarjeta space-y-1 text-center">
          <div className="text-4xl">😌</div>
          <p className="font-semibold">Día de descanso</p>
          <p className="text-sm text-slate-500">No tienes entreno este día. Descansar también es parte del progreso.</p>
        </div>
      ) : (
        delDia.map((e) => <SesionCliente key={e.id} entreno={e} ejercicios={usados} />)
      )}

      {entrenos.length > 0 && (
        <section className="tarjeta">
          <h2 className="subtitulo mb-2">Tu semana</h2>
          <ul className="space-y-1.5">
            {entrenos.map((e) => (
              <li key={e.id}>
                <Link href={enlace(e.fecha)} className={`flex items-center justify-between rounded-lg border border-l-4 border-slate-200 px-3 py-2 text-sm hover:bg-slate-50 ${COLOR_TIPO[e.tipo]}`}>
                  <span>
                    <span className="font-semibold">{DIAS_LARGOS[dias.indexOf(e.fecha)]}</span> · {e.titulo}
                  </span>
                  {e.completado_en ? <span className="text-ok-700">✓</span> : <span className="text-slate-400">→</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
