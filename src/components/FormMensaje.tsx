"use client";

import { useActionState, useRef, useState } from "react";
import type { EstadoMensaje } from "@/app/(app)/mensajes/acciones";
import { NOTAS_RAPIDAS, TEMAS, type NotaRapida, type TemaMensaje } from "@/lib/mensajes";

/**
 * Caja para escribir un mensaje. Al cliente le enseña además "notas rápidas":
 * botones con frases hechas para avisar en un segundo desde el móvil
 * (p. ej. "Este día se me complica" + elegir el día).
 */
export default function FormMensaje({
  accion,
  conNotasRapidas = false,
  temaInicial = "general",
  hoy,
}: {
  accion: (e: EstadoMensaje, fd: FormData) => Promise<EstadoMensaje>;
  conNotasRapidas?: boolean;
  temaInicial?: TemaMensaje;
  hoy: string;
}) {
  const [estado, enviar, enviando] = useActionState(accion, {});
  const [texto, setTexto] = useState("");
  const [tema, setTema] = useState<TemaMensaje>(temaInicial);
  const [conFecha, setConFecha] = useState(temaInicial === "dia");
  const [fecha, setFecha] = useState(temaInicial === "dia" ? hoy : "");
  const caja = useRef<HTMLTextAreaElement>(null);

  // Tras enviar bien: vaciar y volver al tema general
  const [enviados, setEnviados] = useState(0);
  if ((estado.ok ?? 0) !== enviados) {
    setEnviados(estado.ok ?? 0);
    setTexto("");
    setTema("general");
    setConFecha(false);
    setFecha("");
  }

  function usarNota(n: NotaRapida) {
    // Si ya había algo escrito no se borra: solo se cambia el tema
    setTexto((t) => (t.trim() ? t : n.texto + ". "));
    setTema(n.tema);
    setConFecha(!!n.conFecha);
    setFecha(n.conFecha ? fecha || hoy : "");
    setTimeout(() => {
      const c = caja.current;
      if (c) {
        c.focus();
        c.setSelectionRange(c.value.length, c.value.length);
      }
    }, 0);
  }

  return (
    <form action={enviar} className="space-y-2">
      {conNotasRapidas && (
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {NOTAS_RAPIDAS.map((n) => (
            <button
              key={n.texto}
              type="button"
              onClick={() => usarNota(n)}
              className="shrink-0 rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-marca-500 hover:text-marca-700"
            >
              {TEMAS[n.tema].icono} {n.texto}
            </button>
          ))}
        </div>
      )}

      {(tema !== "general" || conFecha) && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 px-2 py-1.5 text-xs text-slate-600">
          <span className="font-semibold">
            {TEMAS[tema].icono} Sobre: {TEMAS[tema].texto}
          </span>
          {conFecha && (
            <label className="flex items-center gap-1">
              día
              <input
                type="date"
                value={fecha}
                min={hoy}
                onChange={(e) => setFecha(e.target.value)}
                className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-xs"
              />
            </label>
          )}
          <button
            type="button"
            className="ml-auto text-slate-400 hover:text-slate-700"
            onClick={() => {
              setTema("general");
              setConFecha(false);
              setFecha("");
            }}
          >
            Quitar ✕
          </button>
        </div>
      )}

      <input type="hidden" name="tema" value={tema} />
      <input type="hidden" name="fecha" value={conFecha ? fecha : ""} />
      <div className="flex items-end gap-2">
        <textarea
          ref={caja}
          name="texto"
          rows={2}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            // En ordenador: Ctrl/Cmd + Enter envía
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) e.currentTarget.form?.requestSubmit();
          }}
          className="campo min-h-[2.75rem] flex-1 resize-y"
          placeholder="Escribe tu mensaje…"
          maxLength={4000}
          required
        />
        <button className="boton h-11 shrink-0" disabled={enviando || !texto.trim()}>
          {enviando ? "…" : "Enviar"}
        </button>
      </div>
      {estado.error && <p className="text-sm text-red-600">{estado.error}</p>}
    </form>
  );
}
