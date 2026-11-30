"use client";

import { useActionState } from "react";
import type { EstadoEntreno } from "@/app/(app)/entrenamiento/acciones";

export default function BotonCopiarSemana({ accion }: { accion: () => Promise<EstadoEntreno> }) {
  const [estado, enviar, enviando] = useActionState(accion, {});
  return (
    <form action={enviar} className="flex flex-col items-end">
      <button className="boton-sec" disabled={enviando}>{enviando ? "Copiando…" : "Copiar a la semana siguiente"}</button>
      {estado.error && <p className="mt-1 text-xs text-red-600">{estado.error}</p>}
    </form>
  );
}
