import { fail, handleError, json, readJson } from "@/lib/http";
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
    const data = await editarEvaluacion(idRegistro((await params).clave), await readJson(request));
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
