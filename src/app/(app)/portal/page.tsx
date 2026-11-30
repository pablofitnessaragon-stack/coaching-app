import Link from "next/link";
import { redirect } from "next/navigation";
import { usuarioActual } from "@/lib/auth";
import { contarSinLeer, listarClientes, obtenerMensajes, obtenerPesos, obtenerPlanes } from "@/lib/datos";
import { RITMO_POR_DEFECTO } from "@/lib/nutrition/peso";
import { NOMBRE_OBJETIVO } from "@/lib/nutrition/tipos";
import GraficaPeso from "@/components/GraficaPeso";
import TablaObjetivos from "@/components/TablaObjetivos";
import { obtenerComidas, obtenerDiasConEntreno, obtenerTiposDia, objetivosPorTipo, tipoDiaDe } from "@/lib/diario-datos";
import { hoyEnEspana, sumarDias, sumarValores } from "@/lib/nutrition/diario";
import { obtenerEntrenos } from "@/lib/entrenamiento/datos";
import { NOMBRE_TIPO, resumenSesion } from "@/lib/entrenamiento/rutina";
import Conversacion from "@/components/Conversacion";
import FormMensaje from "@/components/FormMensaje";
import { fmtNum, hoyIso } from "@/components/ui";
import { enviarMensaje } from "../mensajes/acciones";

export const metadata = { title: "Mi espacio" };

/**
 * Portal del cliente (versión mínima; la completa llega en las fases 3 y 4).
 *
 * Privacidad: la base de datos solo devuelve la ficha del propio cliente y
 * solo si el entrenador le ha dado acceso (regla soy_cliente). Si no, la
 * consulta devuelve una lista vacía y mostramos el aviso.
 */
export default async function Portal() {
  const u = await usuarioActual();
  if (u.rol === "entrenador") redirect("/clientes");

  const [ficha] = await listarClientes();
  if (!ficha) {
    return (
      <div className="tarjeta mx-auto max-w-lg space-y-2 text-center">
        <h1 className="titulo">Hola{u.nombre ? `, ${u.nombre}` : ""}</h1>
        <p className="text-slate-600">
          Tu entrenador todavía no te ha dado acceso. En cuanto lo haga, aquí verás tu progreso y tus objetivos.
        </p>
      </div>
    );
  }

  const hoy = hoyEnEspana();
  const [pesos, planes, entrenosHoy, mensajes, sinLeer, comidasHoy, tiposHoy, conEntreno] = await Promise.all([
    obtenerPesos([ficha.id]),
    obtenerPlanes([ficha.id], true),
    obtenerEntrenos(ficha.id, hoy, hoy),
    obtenerMensajes(ficha.id),
    contarSinLeer(false),
    obtenerComidas(ficha.id, hoy, hoy),
    obtenerTiposDia(ficha.id, hoy, hoy),
    obtenerDiasConEntreno(ficha.id, sumarDias(hoy, -6), sumarDias(hoy, 6)),
  ]);
  const nuevos = sinLeer[ficha.id] ?? 0;
  const registros = pesos.map((p) => ({ fecha: p.fecha, pesoKg: p.peso_kg }));
  const plan = planes[0];
  // Comidas de hoy frente al objetivo de hoy
  const kcalHoy = sumarValores(comidasHoy).kcal;
  const tipoHoy = plan ? tipoDiaDe(hoy, tiposHoy, conEntreno, plan.objetivos_dia.map((o) => o.tipo_dia)) : null;
  const objetivoHoy = plan && tipoHoy ? objetivosPorTipo(plan.objetivos_dia)[tipoHoy] : undefined;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="titulo">Hola, {ficha.nombre}</h1>
        <p className="text-sm text-slate-500">Objetivo: {NOMBRE_OBJETIVO[ficha.objetivo]}</p>
      </div>
      <Link href="/portal/entrenamiento" className="tarjeta block space-y-1 hover:border-marca-500">
        <div className="flex items-center justify-between">
          <h2 className="subtitulo">Entreno de hoy</h2>
          <span className="text-sm font-semibold text-marca-700">Ver →</span>
        </div>
        {entrenosHoy.length === 0 ? (
          <p className="text-sm text-slate-500">Hoy toca descanso 😌</p>
        ) : (
          entrenosHoy.map((e) => (
            <p key={e.id} className="text-sm">
              {e.completado_en ? "✅" : "🏋️"} <span className="font-semibold">{e.titulo}</span>
              <span className="text-slate-500"> · {NOMBRE_TIPO[e.tipo]} · ≈ {resumenSesion(e.ejercicios).duracionMin} min</span>
            </p>
          ))
        )}
      </Link>
      {/* Diario de comidas */}
      <section className="tarjeta flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="subtitulo">Comidas de hoy</h2>
          <p className="text-sm text-slate-500">
            {comidasHoy.length === 0
              ? "Aún no has apuntado nada hoy."
              : <><b className="text-slate-800">{fmtNum(kcalHoy)} kcal</b>{objetivoHoy ? ` de ${fmtNum(objetivoHoy.kcal)}` : ""} · {comidasHoy.length} alimentos</>}
          </p>
          {objetivoHoy && (
            <div className="mt-2 h-2 w-56 max-w-full overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full degradado-marca" style={{ width: `${Math.min(100, (kcalHoy / objetivoHoy.kcal) * 100)}%` }} />
            </div>
          )}
        </div>
        <Link href="/portal/comidas" className="boton">Apuntar comida</Link>
      </section>
      <section className="tarjeta space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="subtitulo">Habla con tu entrenador</h2>
          {nuevos > 0 && (
            <span className="rounded-full bg-marca-600 px-2 py-0.5 text-xs font-bold text-white">
              {nuevos === 1 ? "1 mensaje nuevo" : `${nuevos} mensajes nuevos`}
            </span>
          )}
          <Link href="/mensajes" className="ml-auto text-sm font-medium text-marca-700 hover:underline">Ver todo →</Link>
        </div>
        {mensajes.length > 0 && (
          <Conversacion mensajes={mensajes.slice(-3)} soyEntrenador={false} nombreOtro="tu entrenador" />
        )}
        <FormMensaje accion={enviarMensaje.bind(null, ficha.id)} conNotasRapidas hoy={hoyIso()} />
      </section>
      <section className="tarjeta space-y-2">
        <h2 className="subtitulo">Tu peso</h2>
        <GraficaPeso registros={registros} ritmo={RITMO_POR_DEFECTO[ficha.objetivo]} />
      </section>
      {plan && (
        <section className="tarjeta space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="subtitulo">Tus objetivos diarios</h2>
            <Link href="/mensajes?tema=objetivos" className="text-sm font-medium text-marca-700 hover:underline">💬 Comentar</Link>
          </div>
          <TablaObjetivos objetivos={plan.objetivos_dia} />
        </section>
      )}
    </div>
  );
}
