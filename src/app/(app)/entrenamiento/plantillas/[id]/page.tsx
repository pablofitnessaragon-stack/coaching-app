import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerEjerciciosPropios, obtenerPlantilla } from "@/lib/entrenamiento/datos";
import EditorSesion from "@/components/entrenamiento/EditorSesion";
import { borrarPlantilla, guardarPlantilla } from "../../acciones";

export const metadata = { title: "Plantilla" };

export default async function EditarPlantilla({ params }: PageProps<"/entrenamiento/plantillas/[id]">) {
  const { id } = await params;
  const [p, propios] = await Promise.all([obtenerPlantilla(id), obtenerEjerciciosPropios()]);
  if (!p) notFound();
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <Link href="/entrenamiento/plantillas" className="text-sm text-slate-500 hover:underline">← Plantillas</Link>
      <EditorSesion
        inicial={{ titulo: p.titulo, notas: p.notas, ejercicios: p.ejercicios }}
        propios={propios}
        accion={guardarPlantilla}
        ocultos={{ id: p.id }}
        textoGuardar="Guardar cambios"
      />
      <form action={borrarPlantilla.bind(null, p.id)} className="text-right">
        <button className="text-sm font-semibold text-red-600 hover:underline">Borrar plantilla</button>
        <p className="ayuda">Los entrenos que ya pusiste con ella no se borran.</p>
      </form>
    </div>
  );
}
