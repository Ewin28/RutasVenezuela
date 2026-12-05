import { fail, handleError, json, readJson } from "@/lib/http";
import { leerSesion } from "@/lib/sesion";
import { crearRutaDinamica, listarRutasDeVisitante } from "@/server/rutas";

export const dynamic = "force-dynamic";

async function documentoDeVisitante(): Promise<string | Response> {
  const sesion = await leerSesion();
  if (!sesion) {
    return fail(401, "sesion_requerida", "Iniciá sesión como visitante para usar tus rutas.");
  }
  if (sesion.rol !== "visitante" || !sesion.documento) {
    return fail(
      403,
      "rol_incorrecto",
      "Solo una sesión de visitante puede crear y ver sus propias rutas.",
    );
  }
  return sesion.documento;
}

export async function GET() {
  try {
    const documento = await documentoDeVisitante();
    if (typeof documento !== "string") return documento;
    return json({ data: await listarRutasDeVisitante(documento) });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const documento = await documentoDeVisitante();
    if (typeof documento !== "string") return documento;
    const data = await crearRutaDinamica(documento, await readJson(request));
    return json({ data }, 201);
  } catch (error) {
    return handleError(error);
  }
}
