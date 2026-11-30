import { obtenerEjerciciosPropios } from "@/lib/entrenamiento/datos";
import Biblioteca from "@/components/entrenamiento/Biblioteca";

export const metadata = { title: "Ejercicios" };

export default async function PaginaEjercicios() {
  const propios = await obtenerEjerciciosPropios();
  return <Biblioteca propios={propios} />;
}
