import Link from "next/link";
import { usuarioActual } from "@/lib/auth";
import { contarSinLeer } from "@/lib/datos";
import { cerrarSesion } from "../login/acciones";

export default async function LayoutApp({ children }: LayoutProps<"/">) {
  const u = await usuarioActual();
  // Mensajes que me han escrito y aún no he leído (aviso rojo en "Mensajes")
  const sinLeer = Object.values(await contarSinLeer(u.rol === "entrenador")).reduce((a, b) => a + b, 0);
  const enlaceMensajes = (
    <Link href="/mensajes" className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 hover:bg-slate-100 sm:px-3">
      Mensajes
      {sinLeer > 0 && (
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-marca-600 px-1 text-[11px] font-bold text-white">
          {sinLeer}
        </span>
      )}
    </Link>
  );
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="franja-marca" />
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 sm:gap-4">
          <Link href="/" className="flex shrink-0 items-center gap-2 font-bold">
            <span className="flex h-8 w-8 items-center justify-center degradado-marca rounded-lg font-extrabold text-white shadow-sm">C</span>
            <span className="hidden sm:inline">Coaching</span>
          </Link>
          {u.rol === "entrenador" && (
            <nav className="flex min-w-0 gap-0.5 overflow-x-auto text-sm font-medium sm:gap-1">
              <Link href="/clientes" className="whitespace-nowrap rounded-lg px-2 py-1.5 hover:bg-slate-100 sm:px-3">Clientes</Link>
              <Link href="/entrenamiento" className="whitespace-nowrap rounded-lg px-2 py-1.5 hover:bg-slate-100 sm:px-3">Entrenamiento</Link>
              <Link href="/portal/comidas" className="whitespace-nowrap rounded-lg px-2 py-1.5 hover:bg-slate-100 sm:px-3">Comidas</Link>
              {enlaceMensajes}
              <Link href="/ajustes" className="whitespace-nowrap rounded-lg px-2 py-1.5 hover:bg-slate-100 sm:px-3">Ajustes</Link>
            </nav>
          )}
          {u.rol === "cliente" && (
            <nav className="flex min-w-0 gap-0.5 overflow-x-auto text-sm font-medium sm:gap-1">
              <Link href="/portal" className="whitespace-nowrap rounded-lg px-2 py-1.5 hover:bg-slate-100 sm:px-3">Mi espacio</Link>
              <Link href="/portal/entrenamiento" className="whitespace-nowrap rounded-lg px-2 py-1.5 hover:bg-slate-100 sm:px-3">Entrenamiento</Link>
              <Link href="/portal/comidas" className="whitespace-nowrap rounded-lg px-2 py-1.5 hover:bg-slate-100 sm:px-3">Comidas</Link>
              {enlaceMensajes}
            </nav>
          )}
          <form action={cerrarSesion} className="ml-auto shrink-0">
            <button className="rounded-lg px-2 py-1.5 text-sm text-slate-600 hover:bg-slate-100 sm:px-3">Salir</button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:py-8">{children}</main>
    </div>
  );
}
