import type { Mensaje } from "@/lib/datos";
import { TEMAS, fmtDia, fmtMomento } from "@/lib/mensajes";

/**
 * Lista de mensajes tipo chat. Los míos a la derecha (rojo de la marca) y los
 * de la otra persona a la izquierda. Si el mensaje va sobre un tema o un día
 * concreto, se ve una etiqueta encima del texto.
 */
export default function Conversacion({
  mensajes,
  soyEntrenador,
  nombreOtro,
  borrar,
}: {
  mensajes: Mensaje[];
  soyEntrenador: boolean;
  nombreOtro: string;
  /** Solo el entrenador puede borrar mensajes. */
  borrar?: (mensajeId: string) => () => Promise<void>;
}) {
  if (mensajes.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-slate-500">
        {soyEntrenador
          ? `Todavía no hay mensajes con ${nombreOtro}.`
          : "Todavía no hay mensajes. Escribe a tu entrenador lo que necesites: dudas, cambios de planes, cómo te encuentras…"}
      </p>
    );
  }
  const ultimoMioLeido = [...mensajes].reverse().find((m) => m.de_entrenador === soyEntrenador)?.id;
  return (
    <ul className="space-y-2">
      {mensajes.map((m) => {
        const mio = m.de_entrenador === soyEntrenador;
        const tema = m.tema !== "general" || m.fecha;
        return (
          <li key={m.id} className={`group flex ${mio ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] sm:max-w-[70%] ${mio ? "items-end" : "items-start"} flex flex-col`}>
              <div
                className={`whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm ${
                  mio ? "rounded-br-sm bg-marca-600 text-white" : "rounded-bl-sm bg-slate-100 text-slate-800"
                }`}
              >
                {tema && (
                  <div className={`mb-1 text-xs font-semibold ${mio ? "text-white/80" : "text-slate-500"}`}>
                    {TEMAS[m.tema].icono} {m.tema === "dia" ? "Día" : TEMAS[m.tema].texto}
                    {m.fecha && ` · ${fmtDia(m.fecha)}`}
                  </div>
                )}
                {m.texto}
              </div>
              <div className="mt-0.5 flex items-center gap-2 px-1 text-[11px] text-slate-400">
                <span>{fmtMomento(m.created_at)}</span>
                {mio && m.id === ultimoMioLeido && <span>{m.leido_at ? "· Leído" : "· Enviado"}</span>}
                {borrar && (
                  <form action={borrar(m.id)}>
                    <button className="hover:text-red-600 sm:opacity-0 sm:group-hover:opacity-100">Borrar</button>
                  </form>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
