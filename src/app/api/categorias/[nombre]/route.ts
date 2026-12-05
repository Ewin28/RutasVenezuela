import { fail, handleError, json, readJson } from "@/lib/http";
import {
  actualizarCategoria,
  eliminarCategoria,
  obtenerCategoria,
} from "@/server/categorias";

export const dynamic = "force-dynamic";

type Contexto = { params: Promise<{ nombre: string }> };

function noEncontrada() {
  return fail(404, "not_found", "La categoría no existe.");
}

export async function GET(_request: Request, { params }: Contexto) {
  try {
    const data = await obtenerCategoria((await params).nombre);
    return data ? json({ data }) : noEncontrada();
  } catch (error) {
    return handleError(error);
  }
}

export async function PUT(request: Request, { params }: Contexto) {
  try {
    const data = await actualizarCategoria((await params).nombre, await readJson(request));
    return data ? json({ data }) : noEncontrada();
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, { params }: Contexto) {
  try {
    return (await eliminarCategoria((await params).nombre))
      ? new Response(null, { status: 204 })
      : noEncontrada();
  } catch (error) {
    return handleError(error);
  }
}
