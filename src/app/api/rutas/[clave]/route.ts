import { fail, handleError, json, readJson } from "@/lib/http";
import { claveRuta, deleteRuta, getRuta, guardarRuta } from "@/server/rutas";

export const dynamic = "force-dynamic";

type Contexto = { params: Promise<{ clave: string }> };

function noEncontrada() {
  return fail(404, "not_found", "La ruta no existe.");
}

export async function GET(_request: Request, { params }: Contexto) {
  try {
    const ruta = await getRuta(claveRuta((await params).clave));
    return ruta ? json({ data: ruta }) : noEncontrada();
  } catch (error) {
    return handleError(error);
  }
}

export async function PUT(request: Request, { params }: Contexto) {
  try {
    const clave = claveRuta((await params).clave);
    const ruta = await guardarRuta(await readJson(request), clave);
    return ruta ? json({ data: ruta }) : noEncontrada();
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, { params }: Contexto) {
  try {
    const borrada = await deleteRuta(claveRuta((await params).clave));
    return borrada ? new Response(null, { status: 204 }) : noEncontrada();
  } catch (error) {
    return handleError(error);
  }
}
