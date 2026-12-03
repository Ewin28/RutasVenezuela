import { fail, handleError, json, readJson } from "@/lib/http";
import { codigoCredencial, getCredencial, guardarCredencial, borrarCredencial, actuarCredencial } from "@/server/comercial";

export const dynamic = "force-dynamic";

type Contexto = { params: Promise<{ clave: string }> };

function noEncontrada() {
  return fail(404, "not_found", "La credencial no existe.");
}

export async function GET(_request: Request, { params }: Contexto) {
  try {
    const data = await getCredencial(codigoCredencial((await params).clave));
    return data ? json({ data }) : noEncontrada();
  } catch (error) {
    return handleError(error);
  }
}

export async function PUT(request: Request, { params }: Contexto) {
  try {
    const clave = codigoCredencial((await params).clave);
    const resultado = await guardarCredencial(await readJson(request), clave);
    return resultado ? json(resultado) : noEncontrada();
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, { params }: Contexto) {
  try {
    return await borrarCredencial(codigoCredencial((await params).clave))
      ? new Response(null, { status: 204 }) : noEncontrada();
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request, { params }: Contexto) {
  try {
    const codigo = codigoCredencial((await params).clave);
    const data = await actuarCredencial(codigo, await readJson(request));
    return data ? json({ data }) : noEncontrada();
  } catch (error) {
    return handleError(error);
  }
}
