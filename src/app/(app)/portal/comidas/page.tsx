import Link from "next/link";
import { redirect } from "next/navigation";
import { usuarioActual } from "@/lib/auth";
import { listarClientes, obtenerPlanes } from "@/lib/datos";
import { hoyEnEspana } from "@/lib/nutrition/diario";
import DiarioDia from "@/components/DiarioDia";

export const metadata = { title: "Mis comidas" };

/**
 * Diario de comidas del cliente: apunta lo que come (en gramos o medidas
 * caseras) y ve al momento las kcal y macros frente a su objetivo del día.
 */
export default async function MisComidas({ searchParams }: PageProps<"/portal/comidas">) {
  const u = await usuarioActual();
  if (u.rol === "entrenador") redirect("/clientes");
  const [ficha] = await listarClientes();
  if (!ficha) redirect("/portal");

  const hoy = hoyEnEspana();
  const { fecha: f } = await searchParams;
  const fecha = typeof f === "string" && /^\d{4}-\d{2}-\d{2}$/.test(f) && f <= hoy ? f : hoy;
  const [plan] = await obtenerPlanes([ficha.id], true);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <Link href="/portal" className="text-sm text-slate-500 hover:underline">← Mi espacio</Link>
        <h1 className="titulo">Mis comidas</h1>
      </div>
      <DiarioDia clienteId={ficha.id} fecha={fecha} objetivos={plan?.objetivos_dia ?? []} rutaBase="/portal/comidas" />
    </div>
  );
}
