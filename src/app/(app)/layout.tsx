import Link from "next/link";
import { usuarioActual } from "@/lib/auth";
import { contarSinLeer } from "@/lib/datos";
import { cerrarSesion } from "../login/acciones";

export default async function LayoutApp({ children }: LayoutProps<"/">) {
  const u = await usuarioActual();
  // Mensajes que me han escrito y aún no he leído (aviso rojo en "Mensajes")
  const sinLeer = Object.values(await contarSinLeer(u.rol === "entrenador")).reduce((a, b) => a + b, 0);
  const enlaceMensajes = (
    <Link href="/mensajes" className="relative rounded-lg px-3 py-1.5 hover:bg-slate-100">
      Mensajes
      {sinLeer > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-marca-600 px-1 text-[11px] font-bold text-white">
          {sinLeer}
        </span>
      )}
    </Link>
  );
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="franja-marca" />
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
          <Link href="/" className="flex items-center gap-2 font-bold">
            <span className="flex h-8 w-8 items-center justify-center degradado-marca rounded-lg font-extrabold text-white shadow-sm">C</span>
            <span className="hidden sm:inline">Coaching</span>
          </Link>
          {u.rol === "entrenador" && (
            <nav className="flex gap-1 text-sm font-medium">
              <Link href="/clientes" className="rounded-lg px-3 py-1.5 hover:bg-slate-100">Clientes</Link>
              {enlaceMensajes}
              <Link href="/ajustes" className="rounded-lg px-3 py-1.5 hover:bg-slate-100">Ajustes</Link>
            </nav>
          )}
          {u.rol === "cliente" && (
            <nav className="flex gap-1 text-sm font-medium">
              <Link href="/portal" className="rounded-lg px-3 py-1.5 hover:bg-slate-100">Mi espacio</Link>
              {enlaceMensajes}
            </nav>
          )}
          <form action={cerrarSesion} className="ml-auto">
            <button className="rounded-lg px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100">Salir</button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:py-8">{children}</main>
    </div>
  );
}
