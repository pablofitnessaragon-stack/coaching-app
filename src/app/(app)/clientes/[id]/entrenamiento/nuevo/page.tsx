import Link from "next/link";
import { obtenerEjerciciosPropios, obtenerPlantillas } from "@/lib/entrenamiento/datos";
import { esFechaIso, lunesDe } from "@/lib/entrenamiento/rutina";
import EditorSesion from "@/components/entrenamiento/EditorSesion";
import { hoyIso } from "@/components/ui";
import { guardarEntreno } from "@/app/(app)/entrenamiento/acciones";

export const metadata = { title: "Nuevo entreno" };

export default async function NuevoEntreno({ params, searchParams }: PageProps<"/clientes/[id]/entrenamiento/nuevo">) {
  const { id } = await params;
  const { fecha: f } = await searchParams;
  const fecha = esFechaIso(f) ? f : hoyIso();
  const [propios, plantillas] = await Promise.all([obtenerEjerciciosPropios(), obtenerPlantillas()]);
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <Link href={`/clientes/${id}/entrenamiento?semana=${lunesDe(fecha)}`} className="text-sm text-slate-500 hover:underline">← Semana</Link>
      <EditorSesion
        inicial={{ titulo: "", notas: "", ejercicios: [] }}
        propios={propios}
        plantillas={plantillas}
        accion={guardarEntreno}
        ocultos={{ cliente_id: id }}
        textoGuardar="Guardar entreno"
        cabecera={
          <div className="grid grid-cols-2 gap-2 sm:w-72">
            <label className="block">
              <span className="etiqueta">Día</span>
              <input className="campo" type="date" name="fecha" defaultValue={fecha} required />
            </label>
            <label className="block">
              <span className="etiqueta">Repetir</span>
              <select className="campo" name="repetir_semanas" defaultValue="1">
                <option value="1">Solo ese día</option>
                {[2, 3, 4, 5, 6, 8, 10, 12].map((n) => <option key={n} value={n}>{n} semanas</option>)}
              </select>
            </label>
          </div>
        }
      />
    </div>
  );
}
