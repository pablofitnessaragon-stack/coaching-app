"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Vuelve a pedir la página cada cierto tiempo (solo si la pestaña está a la
 * vista) para que aparezcan los mensajes nuevos sin recargar a mano.
 * Además baja hasta el final de la conversación al entrar y al llegar algo nuevo.
 */
export default function AutoRefresco({ segundos = 20, ultimo }: { segundos?: number; ultimo?: string }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, segundos * 1000);
    return () => clearInterval(t);
  }, [router, segundos]);
  useEffect(() => {
    document.getElementById("fin-conversacion")?.scrollIntoView({ block: "end" });
  }, [ultimo]);
  return <div id="fin-conversacion" />;
}
