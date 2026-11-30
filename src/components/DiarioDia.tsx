import Link from "next/link";
import { obtenerAlimentosPropios, obtenerComidas, obtenerDiasConEntreno, obtenerTiposDia, objetivosPorTipo, tipoDiaDe } from "@/lib/diario-datos";
import { apuntarComida, borrarComida, cambiarTipoDia, crearAlimentoPropio, repetirDia } from "@/lib/diario-acciones";
import { COMIDAS, NOMBRE_COMIDA, compararConObjetivo, comidaPorHora, horaEnEspana, hoyEnEspana, sumarDias, sumarValores } from "@/lib/nutrition/diario";
import { NOMBRE_TIPO_DIA } from "@/lib/nutrition/tipos";
import type { ObjetivoDiaFila } from "@/lib/datos";
import BarrasObjetivo from "./BarrasObjetivo";
import AnadirComida from "./AnadirComida";
import { fmtFecha, fmtNum } from "./ui";

/**
 * Pantalla de un día del diario de comidas: objetivo del día con barras,
 * lo apuntado por comidas y el formulario para añadir. La usan el cliente
 * (portal) y el entrenador (ficha → Comidas).
 */
export default async function DiarioDia({
  clienteId,
  fecha,
  objetivos,
  rutaBase,
  vistaEntrenador = false,
}: {
  clienteId: string;
  fecha: string;
  objetivos: ObjetivoDiaFila[];
  /** Ruta de esta pantalla, para navegar entre días (?fecha=...) */
  rutaBase: string;
  vistaEntrenador?: boolean;
}) {
  const hoy = hoyEnEspana();
  const ayer = sumarDias(fecha, -1);
  const [comidas, comidasAyer, tipos, conEntreno, propios] = await Promise.all([
    obtenerComidas(clienteId, fecha, fecha),
    obtenerComidas(clienteId, ayer, ayer),
    obtenerTiposDia(clienteId, fecha, fecha),
    obtenerDiasConEntreno(clienteId, sumarDias(fecha, -6), sumarDias(fecha, 6)),
    obtenerAlimentosPropios(),
  ]);

  const disponibles = objetivos.map((o) => o.tipo_dia);
  const tipoDia = tipoDiaDe(fecha, tipos, conEntreno, disponibles);
  const objetivo = tipoDia ? objetivosPorTipo(objetivos)[tipoDia] ?? null : null;
  const total = sumarValores(comidas);
  const esPasado = fecha < hoy;
  const esFuturo = fecha > hoy;
  const etiquetaDia =
    fecha === hoy ? "Hoy" : fecha === sumarDias(hoy, -1) ? "Ayer" : fmtFecha(fecha, { weekday: "long", day: "numeric", month: "long" });
  const horaInicial = fecha === hoy ? horaEnEspana() : 14;

  return (
    <div className="space-y-4">
      {/* Navegación entre días */}
      <div className="flex items-center justify-between gap-2">
        <Link href={`${rutaBase}?fecha=${ayer}`} className="boton-sec px-3" aria-label="Día anterior">←</Link>
        <div className="text-center">
          <div className="font-semibold capitalize">{etiquetaDia}</div>
          <div className="text-xs text-slate-500">{fmtFecha(fecha)}</div>
        </div>
        {fecha < hoy ? (
          <Link href={`${rutaBase}?fecha=${sumarDias(fecha, 1)}`} className="boton-sec px-3" aria-label="Día siguiente">→</Link>
        ) : (
          <span className="boton-sec invisible px-3">→</span>
        )}
      </div>

      {/* Objetivo del día */}
      <section className="tarjeta space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="subtitulo">
            {fmtNum(total.kcal)} kcal{objetivo ? <span className="font-normal text-slate-500"> de {fmtNum(objetivo.kcal)}</span> : null}
          </h2>
          {disponibles.length > 1 && (
            <form action={cambiarTipoDia.bind(null, clienteId, fecha)} className="flex items-center gap-1">
              <label htmlFor="tipo_dia" className="sr-only">Tipo de día</label>
              <select id="tipo_dia" name="tipo_dia" defaultValue={tipoDia ?? undefined} className="campo w-auto py-1 text-sm">
                {disponibles.map((t) => <option key={t} value={t}>{NOMBRE_TIPO_DIA[t]}</option>)}
              </select>
              <button className="boton-sec px-2 py-1 text-xs">Cambiar</button>
            </form>
          )}
          {disponibles.length === 1 && tipoDia && <span className="text-sm text-slate-500">{NOMBRE_TIPO_DIA[tipoDia]}</span>}
        </div>
        {objetivo ? (
          <BarrasObjetivo filas={compararConObjetivo(total, objetivo)} diaAcabado={esPasado} />
        ) : (
          <p className="text-sm text-slate-500">
            {vistaEntrenador
              ? "Este cliente aún no tiene plan con objetivos. Créalo en la Calculadora para comparar."
              : "Tu entrenador todavía no te ha puesto objetivos. Mientras tanto, apunta lo que comes y verás el total."}
          </p>
        )}
      </section>

      {/* Añadir */}
      {!esFuturo && (
        <section className="tarjeta space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="subtitulo">Apuntar comida</h2>
            {comidas.length === 0 && comidasAyer.length > 0 && (
              <form action={repetirDia.bind(null, clienteId, ayer, fecha)}>
                <button className="boton-sec py-1 text-xs">Repetir lo del día anterior ({comidasAyer.length})</button>
              </form>
            )}
          </div>
          <AnadirComida
            fecha={fecha}
            comidaInicial={comidaPorHora(horaInicial)}
            propios={propios}
            apuntar={apuntarComida.bind(null, clienteId)}
            crearAlimento={crearAlimentoPropio}
          />
        </section>
      )}

      {/* Lo apuntado */}
      <section className="tarjeta space-y-3">
        <h2 className="subtitulo">Lo que {vistaEntrenador ? "ha comido" : "has comido"}</h2>
        {comidas.length === 0 ? (
          <p className="text-sm text-slate-500">Nada apuntado este día.</p>
        ) : (
          COMIDAS.filter((c) => comidas.some((x) => x.comida === c)).map((c) => {
            const lista = comidas.filter((x) => x.comida === c);
            const t = sumarValores(lista);
            return (
              <div key={c}>
                <div className="flex items-baseline justify-between border-b border-slate-200 pb-1">
                  <h3 className="text-sm font-semibold">{NOMBRE_COMIDA[c]}</h3>
                  <span className="text-xs text-slate-500">
                    <b className="text-slate-700">{fmtNum(t.kcal)} kcal</b> · P {fmtNum(t.proteina_g)} · C {fmtNum(t.carbohidratos_g)} · G {fmtNum(t.grasa_g)}
                  </span>
                </div>
                <ul className="divide-y divide-slate-100">
                  {lista.map((x) => (
                    <li key={x.id} className="flex items-center gap-3 py-2 text-sm">
                      <div className="min-w-0 flex-1">
                        <div className="truncate">{x.nombre}</div>
                        <div className="text-xs text-slate-500">{x.medida ?? `${fmtNum(x.gramos)} g`}{x.medida ? ` = ${fmtNum(x.gramos)} g` : ""}</div>
                      </div>
                      <div className="text-right text-xs text-slate-500">
                        <b className="text-sm text-slate-800">{fmtNum(x.kcal)}</b> kcal
                        <div>P {fmtNum(x.proteina_g, 1)} · C {fmtNum(x.carbohidratos_g, 1)} · G {fmtNum(x.grasa_g, 1)}</div>
                      </div>
                      <form action={borrarComida.bind(null, clienteId, x.id)}>
                        <button className="text-xs text-slate-400 hover:text-red-600" aria-label={`Borrar ${x.nombre}`}>✕</button>
                      </form>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })
        )}
        <p className="ayuda">Valores aproximados de tablas de composición (BEDCA y USDA) o de la etiqueta.</p>
      </section>
    </div>
  );
}
