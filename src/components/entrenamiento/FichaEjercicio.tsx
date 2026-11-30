import { EQUIPOS, GRUPOS, youtubeIncrustado, type Ejercicio } from "@/lib/entrenamiento/biblioteca";
import AnimacionEjercicio from "./AnimacionEjercicio";

/** Todo lo de un ejercicio: foto animada (o vídeo), músculos y cómo se hace. */
export default function FichaEjercicio({ ejercicio }: { ejercicio: Ejercicio }) {
  const video = youtubeIncrustado(ejercicio.videoUrl);
  return (
    <div className="space-y-3">
      {video ? (
        <iframe
          src={video}
          title={ejercicio.nombre}
          className="aspect-video w-full rounded-xl"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <AnimacionEjercicio ejercicio={ejercicio} />
      )}
      <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
        <span className="rounded-full bg-marca-100 px-2 py-0.5 text-marca-700">{GRUPOS[ejercicio.grupo]}</span>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700">{EQUIPOS[ejercicio.equipo]}</span>
        {ejercicio.propio && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700">Propio</span>}
      </div>
      {ejercicio.musculos.length > 0 && (
        <p className="text-sm text-slate-600">
          <span className="font-semibold text-slate-800">Músculos: </span>
          {ejercicio.musculos.join(", ")}
        </p>
      )}
      {ejercicio.pasos.length > 0 && (
        <ol className="space-y-2">
          {ejercicio.pasos.map((p, i) => (
            <li key={i} className="flex gap-3 text-sm">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full degradado-marca text-xs font-bold text-white">
                {i + 1}
              </span>
              <span className="pt-0.5">{p}</span>
            </li>
          ))}
        </ol>
      )}
      {ejercicio.videoUrl && !video && (
        <a href={ejercicio.videoUrl} target="_blank" rel="noreferrer" className="boton-sec w-full">
          Ver vídeo
        </a>
      )}
    </div>
  );
}
