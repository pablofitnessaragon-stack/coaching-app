import { exigirEntrenador } from "@/lib/auth";
import Pestanas from "@/components/Pestanas";

export default async function LayoutEntrenamiento({ children }: LayoutProps<"/entrenamiento">) {
  await exigirEntrenador();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="titulo">Entrenamiento</h1>
        <p className="text-sm text-slate-500">
          Tu biblioteca de ejercicios y tus plantillas. Para poner entrenos a un cliente, entra en su ficha → pestaña «Entrenamiento».
        </p>
      </div>
      <Pestanas
        base="/entrenamiento"
        pestanas={[
          { ruta: "", texto: "Ejercicios" },
          { ruta: "/plantillas", texto: "Plantillas" },
        ]}
      />
      <div>{children}</div>
    </div>
  );
}
