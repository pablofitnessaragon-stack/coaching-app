import Link from "next/link";
import { usuarioActual } from "@/lib/auth";
import { contarSinLeer, listarClientes, marcarLeidos, obtenerMensajes, ultimosMensajes } from "@/lib/datos";
import { ES_TEMA, TEMAS, fmtMomento } from "@/lib/mensajes";
import Conversacion from "@/components/Conversacion";
import FormMensaje from "@/components/FormMensaje";
import AutoRefresco from "@/components/AutoRefresco";
import { Insignia, hoyIso } from "@/components/ui";
import { enviarMensaje } from "./acciones";

export const metadata = { title: "Mensajes" };

/**
 * Entrenador: bandeja con todas las conversaciones (las que tienen mensajes
 * sin leer, arriba). Cliente: su conversación con el entrenador.
 */
export default async function Mensajes({ searchParams }: PageProps<"/mensajes">) {
  const u = await usuarioActual();
  if (u.rol === "entrenador") return <Bandeja />;

  const [ficha] = await listarClientes();
  if (!ficha) {
    return (
      <div className="tarjeta mx-auto max-w-lg text-center text-slate-600">
        Tu entrenador todavía no te ha dado acceso. En cuanto lo haga, podrás escribirle desde aquí.
      </div>
    );
  }
  const { tema } = await searchParams;
  await marcarLeidos(ficha.id);
  const mensajes = await obtenerMensajes(ficha.id);
  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <div>
        <Link href="/portal" className="text-sm text-slate-500 hover:underline">← Mi espacio</Link>
        <h1 className="titulo">Mensajes con tu entrenador</h1>
        <p className="text-sm text-slate-500">Dudas, cambios de planes, cómo te encuentras… Toca una nota rápida o escribe lo que quieras.</p>
      </div>
      <section className="tarjeta space-y-4">
        <div className="max-h-[55vh] overflow-y-auto pr-1">
          <Conversacion mensajes={mensajes} soyEntrenador={false} nombreOtro="tu entrenador" />
          <AutoRefresco ultimo={mensajes.at(-1)?.id} />
        </div>
        <FormMensaje
          accion={enviarMensaje.bind(null, ficha.id)}
          conNotasRapidas
          temaInicial={ES_TEMA(tema) ? tema : "general"}
          hoy={hoyIso()}
        />
      </section>
    </div>
  );
}

async function Bandeja() {
  const [clientes, ultimos, sinLeer] = await Promise.all([listarClientes(), ultimosMensajes(), contarSinLeer(true)]);
  const filas = clientes
    .map((c) => ({ c, ultimo: ultimos[c.id], sinLeer: sinLeer[c.id] ?? 0 }))
    .sort(
      (a, b) =>
        Number(b.sinLeer > 0) - Number(a.sinLeer > 0) ||
        (b.ultimo?.created_at ?? "").localeCompare(a.ultimo?.created_at ?? "") ||
        a.c.nombre.localeCompare(b.c.nombre),
    );
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="titulo">Mensajes</h1>
      {filas.length === 0 ? (
        <p className="tarjeta text-center text-slate-600">Todavía no tienes clientes.</p>
      ) : (
        <ul className="tarjeta divide-y divide-slate-200 p-0 sm:p-0">
          {filas.map(({ c, ultimo, sinLeer }) => (
            <li key={c.id}>
              <Link href={`/clientes/${c.id}/mensajes`} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-marca-100 font-bold text-marca-700">
                  {c.nombre.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`truncate ${sinLeer ? "font-bold" : "font-semibold"}`}>{c.nombre}</span>
                    {!c.acceso_portal && <Insignia>Sin acceso al portal</Insignia>}
                    {ultimo && <span className="ml-auto shrink-0 text-xs text-slate-400">{fmtMomento(ultimo.created_at)}</span>}
                  </div>
                  <div className={`truncate text-sm ${sinLeer ? "text-slate-800" : "text-slate-500"}`}>
                    {ultimo ? (
                      <>
                        {ultimo.de_entrenador ? "Tú: " : ""}
                        {ultimo.tema !== "general" && `${TEMAS[ultimo.tema].icono} `}
                        {ultimo.texto}
                      </>
                    ) : (
                      "Sin mensajes"
                    )}
                  </div>
                </div>
                {sinLeer > 0 && (
                  <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-marca-600 px-1.5 text-xs font-bold text-white">
                    {sinLeer}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
