import { fail, handleError, json } from "@/lib/http";
import { leerSesion } from "@/lib/sesion";
import { destinosEvaluables } from "@/server/seguimiento";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const sesion = await leerSesion();
    if (!sesion) return fail(401, "sesion_requerida", "Inicia sesión como visitante para evaluar.");
    if (sesion.rol !== "visitante" || !sesion.documento) {
      return fail(403, "rol_incorrecto", "Solo un visitante puede publicar una evaluación.");
    }
    return json({ data: await destinosEvaluables(sesion.documento) });
  } catch (error) {
    return handleError(error);
  }
}
