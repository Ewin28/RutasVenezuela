import { redirect } from "next/navigation";
import { MisEvaluaciones } from "@/components/visitante/MisEvaluaciones";
import { leerSesion } from "@/lib/sesion";
import { listarEvaluacionesDeVisitante } from "@/server/seguimiento";

export default async function EvaluacionesDelVisitantePage() {
  const sesion = await leerSesion();
  if (!sesion) redirect("/ingresar?modo=visitante&next=%2Fexplorar%2Fevaluaciones");
  if (sesion.rol !== "visitante" || !sesion.documento) redirect("/explorar");

  const evaluaciones = await listarEvaluacionesDeVisitante(sesion.documento);
  return <MisEvaluaciones evaluaciones={evaluaciones} />;
}
