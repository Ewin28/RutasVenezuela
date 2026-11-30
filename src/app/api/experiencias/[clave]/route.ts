import { fail, handleError, json, readJson } from "@/lib/http";
import { idExperiencia, getExperiencia, guardarExperiencia, borrarExperiencia } from "@/server/comercial";

export const dynamic = "force-dynamic";

type Contexto = { params: Promise<{ clave: string }> };

function noEncontrada() {
  return fail(404, "not_found", "La experiencia no existe.");
}

export async function GET(_request: Request, { params }: Contexto) {
  try {
    const data = await getExperiencia(idExperiencia((await params).clave));
    return data ? json({ data }) : noEncontrada();
  } catch (error) {
    return handleError(error);
  }
}

export async function PUT(request: Request, { params }: Contexto) {
  try {
    const clave = idExperiencia((await params).clave);
    const data = await guardarExperiencia(await readJson(request), clave);
    return data ? json({ data }) : noEncontrada();
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, { params }: Contexto) {
  try {
    return await borrarExperiencia(idExperiencia((await params).clave))
      ? new Response(null, { status: 204 }) : noEncontrada();
  } catch (error) {
    return handleError(error);
  }
}
