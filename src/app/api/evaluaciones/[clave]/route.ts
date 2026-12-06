import { fail, handleError, json, readJson } from "@/lib/http";
import { leerSesion } from "@/lib/sesion";
import { idRegistro, getEvaluacion, editarEvaluacion, borrarEvaluacion } from "@/server/seguimiento";

export const dynamic = "force-dynamic";
type Contexto = { params: Promise<{ clave: string }> };

function noEncontrado() {
  return fail(404, "not_found", "La evaluación no existe.");
}

export async function GET(_request: Request, { params }: Contexto) {
  try {
    const data = await getEvaluacion(idRegistro((await params).clave));
    return data ? json({ data }) : noEncontrado();
  } catch (error) {
    return handleError(error);
  }
}

export async function PUT(request: Request, { params }: Contexto) {
  try {
    const sesion = await leerSesion();
    if (!sesion) {
      return fail(401, "sesion_requerida", "Inicia sesión como visitante para editar tu evaluación.");
    }
    if (sesion.rol !== "visitante" || !sesion.documento) {
      return fail(403, "rol_incorrecto", "Solo la cuenta del visitante emisor puede editar la evaluación.");
    }
    const data = await editarEvaluacion(idRegistro((await params).clave), sesion.documento, await readJson(request));
    if (data === "emisor_incorrecto") {
      return fail(403, "emisor_incorrecto", "Solo el visitante que emitió la evaluación puede editarla.");
    }
    return data ? json({ data }) : noEncontrado();
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, { params }: Contexto) {
  try {
    return await borrarEvaluacion(idRegistro((await params).clave))
      ? new Response(null, { status: 204 }) : noEncontrado();
  } catch (error) {
    return handleError(error);
  }
}
