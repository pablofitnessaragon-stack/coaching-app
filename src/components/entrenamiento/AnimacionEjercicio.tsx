import type { Ejercicio } from "@/lib/entrenamiento/biblioteca";
import { GRUPOS } from "@/lib/entrenamiento/biblioteca";

/**
 * Foto animada del ejercicio (alterna inicio y final del movimiento). Si es
 * un ejercicio propio sin fotos, muestra un recuadro con el grupo muscular.
 */
export default function AnimacionEjercicio({
  ejercicio,
  imagenes,
  texto,
  className = "aspect-[3/2] w-full rounded-xl",
}: {
  ejercicio?: Ejercicio | null;
  /** Para cardio: fotos sueltas aunque no haya ejercicio */
  imagenes?: [string, string] | null;
  /** Texto del recuadro cuando no hay fotos */
  texto?: string;
  className?: string;
}) {
  const fotos = imagenes ?? ejercicio?.imagenes ?? null;
  if (!fotos) {
    return (
      <div className={`${className} flex items-center justify-center degradado-marca p-2 text-center text-sm font-bold text-white`}>
        {texto ?? (ejercicio ? GRUPOS[ejercicio.grupo] : "Ejercicio")}
      </div>
    );
  }
  return (
    <div className={`anim-ejercicio ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={fotos[0]} alt={ejercicio?.nombre ?? ""} loading="lazy" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={fotos[1]} alt="" loading="lazy" />
    </div>
  );
}
