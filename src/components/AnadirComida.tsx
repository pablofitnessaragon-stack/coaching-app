"use client";

import { useActionState, useMemo, useState } from "react";
import { ALIMENTOS_BASE, buscarAlimentos, type Alimento } from "@/lib/alimentos/base";
import { COMIDAS, NOMBRE_COMIDA, gramosDe, leerCantidad, valoresDeCantidad, type Comida } from "@/lib/nutrition/diario";
import type { EstadoDiario } from "@/lib/diario-acciones";
import { fmtNum } from "./ui";

type Accion = (e: EstadoDiario, fd: FormData) => Promise<EstadoDiario>;

/**
 * Buscador de alimentos + cantidad (en gramos o medida casera) con el cálculo
 * de kcal y macros al momento. También permite crear un alimento propio con
 * los datos de la etiqueta.
 */
export default function AnadirComida({
  fecha,
  comidaInicial,
  propios,
  apuntar,
  crearAlimento,
}: {
  fecha: string;
  comidaInicial: Comida;
  propios: Alimento[];
  apuntar: Accion;
  crearAlimento: Accion;
}) {
  const todos = useMemo(() => [...propios, ...ALIMENTOS_BASE], [propios]);
  const [texto, setTexto] = useState("");
  const [elegido, setElegido] = useState<Alimento | null>(null);
  const [medida, setMedida] = useState("g");
  const [cantidad, setCantidad] = useState("");
  const [comida, setComida] = useState<Comida>(comidaInicial);
  const [creando, setCreando] = useState(false);
  // Tras guardar, dejamos el formulario listo para el siguiente alimento
  const [estado, enviar, enviando] = useActionState(async (previo: EstadoDiario, fd: FormData) => {
    const r = await apuntar(previo, fd);
    if (r.ok) {
      setElegido(null);
      setTexto("");
      setCantidad("");
      setMedida("g");
    }
    return r;
  }, {});

  const resultados = useMemo(() => (elegido ? [] : buscarAlimentos(todos, texto, 12)), [todos, texto, elegido]);

  function elegir(x: Alimento) {
    setElegido(x);
    // Si tiene medidas caseras, proponemos la primera con cantidad 1
    if (x.medidas.length > 0) {
      setMedida("0");
      setCantidad("1");
    } else {
      setMedida("g");
      setCantidad("");
    }
  }

  const n = leerCantidad(cantidad);
  const gramos = elegido && n != null ? gramosDe(n, medida === "g" ? null : elegido.medidas[Number(medida)]?.gramos ?? null) : null;
  const vista = elegido && gramos ? valoresDeCantidad(elegido, gramos) : null;

  if (creando) {
    return (
      <FormAlimentoPropio
        accion={crearAlimento}
        nombreInicial={texto}
        alCancelar={() => setCreando(false)}
        alCrear={(x) => {
          setCreando(false);
          elegir(x);
        }}
      />
    );
  }

  return (
    <form action={enviar} className="space-y-3">
      <input type="hidden" name="fecha" value={fecha} />
      <input type="hidden" name="ref" value={elegido?.ref ?? ""} />

      <div>
        <p className="etiqueta" id="titulo-comida">¿En qué comida?</p>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-labelledby="titulo-comida">
          {COMIDAS.map((c) => (
            <label key={c} className={`cursor-pointer rounded-full border px-3 py-1 text-sm ${comida === c ? "border-marca-600 bg-marca-50 font-semibold text-marca-700" : "border-slate-300 text-slate-600"}`}>
              <input type="radio" name="comida" value={c} checked={comida === c} onChange={() => setComida(c)} className="sr-only" />
              {NOMBRE_COMIDA[c]}
            </label>
          ))}
        </div>
      </div>

      {!elegido ? (
        <div>
          <label className="etiqueta" htmlFor="buscar">Alimento</label>
          <input
            id="buscar"
            autoFocus={!!estado.ok}
            className="campo"
            placeholder="Escribe: arroz, pollo, plátano, yogur..."
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            autoComplete="off"
          />
          {texto.trim().length > 0 && (
            <ul className="mt-1 max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
              {resultados.map((x) => (
                <li key={x.ref}>
                  <button type="button" onClick={() => elegir(x)} className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-slate-50">
                    <span>
                      {x.nombre}
                      {x.marca && <span className="text-slate-500"> · {x.marca}</span>}
                      {x.propio && <span className="ml-1 rounded bg-sky-100 px-1 text-xs text-sky-800">propio</span>}
                    </span>
                    <span className="whitespace-nowrap text-xs text-slate-500">{fmtNum(x.kcal)} kcal/100 g</span>
                  </button>
                </li>
              ))}
              <li>
                <button type="button" onClick={() => setCreando(true)} className="w-full px-3 py-2 text-left text-sm font-medium text-marca-700 hover:bg-slate-50">
                  {resultados.length === 0 ? "No lo encuentro: " : "¿No está? "}crear «{texto.trim()}» con los datos de la etiqueta
                </button>
              </li>
            </ul>
          )}
        </div>
      ) : (
        <div className="space-y-3 rounded-xl border border-slate-200 p-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-semibold">{elegido.nombre}{elegido.marca ? ` · ${elegido.marca}` : ""}</div>
              <div className="text-xs text-slate-500">
                Por 100 g: {fmtNum(elegido.kcal)} kcal · P {fmtNum(elegido.proteina_g, 1)} · C {fmtNum(elegido.carbohidratos_g, 1)} · G {fmtNum(elegido.grasa_g, 1)}
              </div>
            </div>
            <button type="button" className="text-sm text-slate-500 underline" onClick={() => setElegido(null)}>Cambiar</button>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-24">
              <label className="etiqueta" htmlFor="cantidad">Cantidad</label>
              <input id="cantidad" name="cantidad" className="campo" inputMode="decimal" value={cantidad} onChange={(e) => setCantidad(e.target.value)} placeholder={medida === "g" ? "150" : "1"} required autoFocus />
            </div>
            <div className="min-w-44 flex-1">
              <label className="etiqueta" htmlFor="medida">Medida</label>
              <select id="medida" name="medida" className="campo" value={medida} onChange={(e) => setMedida(e.target.value)}>
                {elegido.medidas.map((m, i) => (
                  <option key={m.nombre} value={String(i)}>{m.nombre} (≈ {fmtNum(m.gramos)} g)</option>
                ))}
                <option value="g">gramos</option>
              </select>
            </div>
          </div>
          {vista && (
            <div className="grid grid-cols-4 gap-2 rounded-lg bg-slate-50 p-2 text-center text-sm">
              <div><div className="text-xs text-slate-500">kcal</div><b>{fmtNum(vista.kcal)}</b></div>
              <div><div className="text-xs text-slate-500">Proteína</div><b>{fmtNum(vista.proteina_g, 1)} g</b></div>
              <div><div className="text-xs text-slate-500">Carbos</div><b>{fmtNum(vista.carbohidratos_g, 1)} g</b></div>
              <div><div className="text-xs text-slate-500">Grasa</div><b>{fmtNum(vista.grasa_g, 1)} g</b></div>
              {medida !== "g" && <div className="col-span-4 text-xs text-slate-500">≈ {fmtNum(gramos)} g. Las medidas caseras son aproximadas.</div>}
            </div>
          )}
          <button className="boton w-full sm:w-auto" disabled={enviando || !vista}>{enviando ? "Guardando…" : `Añadir a ${NOMBRE_COMIDA[comida].toLowerCase()}`}</button>
        </div>
      )}
      {estado.error && <p className="text-sm text-red-600">{estado.error}</p>}
      {estado.ok && !elegido && <p className="text-sm text-ok-700">{estado.mensaje}</p>}
    </form>
  );
}

/** Crear un alimento con los datos de la etiqueta (por 100 g). */
function FormAlimentoPropio({
  accion,
  nombreInicial,
  alCancelar,
  alCrear,
}: {
  accion: Accion;
  nombreInicial: string;
  alCancelar: () => void;
  alCrear: (x: Alimento) => void;
}) {
  // Al crearlo, lo dejamos elegido para apuntarlo directamente
  const [estado, enviar, enviando] = useActionState(async (previo: EstadoDiario, fd: FormData) => {
    const r = await accion(previo, fd);
    if (r.ok && r.nuevoRef) {
      const v = (k: string) => Number(String(fd.get(k) || "0").replace(",", "."));
      const racion = v("racion_g");
      alCrear({
        ref: r.nuevoRef,
        nombre: String(fd.get("nombre")),
        marca: String(fd.get("marca") || "") || null,
        grupo: "Propio",
        kcal: v("kcal"),
        proteina_g: v("proteina_g"),
        carbohidratos_g: v("carbohidratos_g"),
        grasa_g: v("grasa_g"),
        fibra_g: v("fibra_g"),
        medidas: racion > 0 ? [{ nombre: String(fd.get("racion_nombre") || "ración"), gramos: racion }] : [],
        propio: true,
      });
    }
    return r;
  }, {});

  const campo = (name: string, texto: string, placeholder = "") => (
    <div>
      <label className="etiqueta" htmlFor={name}>{texto}</label>
      <input className="campo" id={name} name={name} inputMode="decimal" placeholder={placeholder} />
    </div>
  );

  return (
    <form action={enviar} className="space-y-3">
      <div>
        <h3 className="subtitulo">Nuevo alimento</h3>
        <p className="ayuda">Copia los valores «por 100 g» de la etiqueta. Luego lo encontrarás en el buscador.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="etiqueta" htmlFor="nombre">Nombre</label>
          <input className="campo" id="nombre" name="nombre" defaultValue={nombreInicial} required />
        </div>
        <div>
          <label className="etiqueta" htmlFor="marca">Marca (opcional)</label>
          <input className="campo" id="marca" name="marca" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {campo("kcal", "Kcal", "0")}
        {campo("proteina_g", "Proteína (g)", "0")}
        {campo("carbohidratos_g", "Hidratos (g)", "0")}
        {campo("grasa_g", "Grasas (g)", "0")}
        {campo("fibra_g", "Fibra (g)", "0")}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="etiqueta" htmlFor="racion_nombre">Medida casera (opcional)</label>
          <input className="campo" id="racion_nombre" name="racion_nombre" placeholder="unidad, ración, bol..." />
        </div>
        {campo("racion_g", "Gramos de esa medida", "p. ej. 40")}
      </div>
      {estado.error && <p className="text-sm text-red-600">{estado.error}</p>}
      <div className="flex gap-2">
        <button className="boton" disabled={enviando}>{enviando ? "Guardando…" : "Crear alimento"}</button>
        <button type="button" className="boton-sec" onClick={alCancelar}>Cancelar</button>
      </div>
    </form>
  );
}
