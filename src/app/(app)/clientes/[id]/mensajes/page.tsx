import { exigirEntrenador } from "@/lib/auth";
import { marcarLeidos, obtenerCliente, obtenerMensajes } from "@/lib/datos";
import Conversacion from "@/components/Conversacion";
import FormMensaje from "@/components/FormMensaje";
import AutoRefresco from "@/components/AutoRefresco";
import { hoyIso } from "@/components/ui";
import { borrarMensaje, enviarMensaje } from "../../../mensajes/acciones";

/** Conversación del entrenador con un cliente (pestaña "Mensajes" de la ficha). */
export default async function MensajesCliente({ params }: PageProps<"/clientes/[id]/mensajes">) {
  await exigirEntrenador();
  const { id } = await params;
  // Al abrir la conversación, lo que ha escrito el cliente queda como leído
  await marcarLeidos(id);
  const [c, mensajes] = await Promise.all([obtenerCliente(id), obtenerMensajes(id)]);
  if (!c) return null;
  const ultimo = mensajes.at(-1)?.id;
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      {!c.acceso_portal && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {c.nombre} todavía no tiene acceso al portal, así que no verá estos mensajes. Puedes darle acceso en la pestaña «Ficha».
        </p>
      )}
      <section className="tarjeta space-y-4">
        <div className="max-h-[60vh] overflow-y-auto pr-1">
          <Conversacion
            mensajes={mensajes}
            soyEntrenador
            nombreOtro={c.nombre}
            borrar={(mid) => borrarMensaje.bind(null, id, mid)}
          />
          <AutoRefresco ultimo={ultimo} />
        </div>
        <FormMensaje accion={enviarMensaje.bind(null, id)} hoy={hoyIso()} />
      </section>
    </div>
  );
}
