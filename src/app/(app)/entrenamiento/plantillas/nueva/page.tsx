import Link from "next/link";
import { obtenerEjerciciosPropios } from "@/lib/entrenamiento/datos";
import EditorSesion from "@/components/entrenamiento/EditorSesion";
import { guardarPlantilla } from "../../acciones";

export const metadata = { title: "Nueva plantilla" };

export default async function NuevaPlantilla() {
  const propios = await obtenerEjerciciosPropios();
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <Link href="/entrenamiento/plantillas" className="text-sm text-slate-500 hover:underline">← Plantillas</Link>
      <EditorSesion
        inicial={{ titulo: "", notas: "", ejercicios: [] }}
        propios={propios}
        accion={guardarPlantilla}
        textoGuardar="Guardar plantilla"
      />
    </div>
  );
}
