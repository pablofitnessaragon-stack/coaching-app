import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerEjerciciosPropios, obtenerEntreno, obtenerPlantillas } from "@/lib/entrenamiento/datos";
import { lunesDe } from "@/lib/entrenamiento/rutina";
import EditorSesion from "@/components/entrenamiento/EditorSesion";
import { CARAS } from "@/components/entrenamiento/TarjetaEntreno";
import { fmtFecha } from "@/components/ui";
import { borrarEntreno, guardarEntreno } from "@/app/(app)/entrenamiento/acciones";

export const metadata = { title: "Entreno" };

export default async function EditarEntreno({ params }: PageProps<"/clientes/[id]/entrenamiento/[entrenoId]">) {
  const { id, entrenoId } = await params;
  const [e, propios, plantillas] = await Promise.all([obtenerEntreno(entrenoId), obtenerEjerciciosPropios(), obtenerPlantillas()]);
  if (!e || e.cliente_id !== id) notFound();
  const respondido = e.completado_en || e.hechos.length > 0 || e.comentario_cliente || e.sensacion;
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <Link href={`/clientes/${id}/entrenamiento?semana=${lunesDe(e.fecha)}`} className="text-sm text-slate-500 hover:underline">← Semana</Link>

      {respondido && (
        <section className="tarjeta space-y-1 border-ok-100 bg-ok-50">
          <h2 className="subtitulo">Lo que ha apuntado el cliente</h2>
          <p className="text-sm">
            {e.completado_en ? `✓ Terminado el ${fmtFecha(e.completado_en, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : "Sin terminar"}
            {" · "}{e.hechos.length}/{e.ejercicios.length} ejercicios hechos
            {e.sensacion ? ` · Sensación ${CARAS[e.sensacion]}` : ""}
          </p>
          {e.comentario_cliente && <p className="rounded-lg bg-white p-2 text-sm">💬 {e.comentario_cliente}</p>}
        </section>
      )}

      <EditorSesion
        inicial={{ titulo: e.titulo, notas: e.notas, ejercicios: e.ejercicios }}
        propios={propios}
        plantillas={plantillas}
        accion={guardarEntreno}
        ocultos={{ id: e.id, cliente_id: id }}
        textoGuardar="Guardar cambios"
        cabecera={
          <label className="block sm:w-40">
            <span className="etiqueta">Día</span>
            <input className="campo" type="date" name="fecha" defaultValue={e.fecha} required />
          </label>
        }
      />
      <form action={borrarEntreno.bind(null, e.id, id, e.fecha)} className="text-right">
        <button className="text-sm font-semibold text-red-600 hover:underline">Borrar este entreno</button>
      </form>
    </div>
  );
}
