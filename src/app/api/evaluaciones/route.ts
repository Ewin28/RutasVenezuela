import { fail, handleError, json, readJson } from "@/lib/http";
import { leerSesion } from "@/lib/sesion";
import { listarEvaluaciones, crearEvaluacion } from "@/server/seguimiento";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    return json({ data: await listarEvaluaciones(new URL(request.url).searchParams) });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const sesion = await leerSesion();
    if (!sesion) return fail(401, "sesion_requerida", "Inicia sesión como visitante para publicar tu evaluación.");
    if (sesion.rol !== "visitante" || !sesion.documento) {
      return fail(403, "rol_incorrecto", "Solo el visitante que vivió el recorrido puede publicar su evaluación.");
    }
    const cuerpo = await readJson(request);
    return json({ data: await crearEvaluacion({ ...cuerpo, visitante: sesion.documento }) }, 201);
  } catch (error) {
    return handleError(error);
  }
}
