import { handleError, json, readJson } from "@/lib/http";
import {
  actualizarPatrimonio,
  eliminarPatrimonio,
  obtenerPatrimonio,
  parseRecurso,
} from "@/server/patrimonio";

export const dynamic = "force-dynamic";

type Contexto = { params: Promise<{ recurso: string; clave: string }> };

export async function GET(_request: Request, { params }: Contexto) {
  try {
    const { recurso, clave } = await params;
    const registro = await obtenerPatrimonio(parseRecurso(recurso), clave);
    if (!registro) {
      return json({ error: { code: "not_found", message: "El registro no existe." } }, 404);
    }
    return json({ data: registro });
  } catch (error) {
    return handleError(error);
  }
}

export async function PUT(request: Request, { params }: Contexto) {
  try {
    const { recurso, clave } = await params;
    const actualizado = await actualizarPatrimonio(
      parseRecurso(recurso),
      clave,
      await readJson(request),
    );
    if (!actualizado) {
      return json({ error: { code: "not_found", message: "El registro no existe." } }, 404);
    }
    return json({ data: actualizado });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, { params }: Contexto) {
  try {
    const { recurso, clave } = await params;
    const borrado = await eliminarPatrimonio(parseRecurso(recurso), clave);
    if (!borrado) {
      return json({ error: { code: "not_found", message: "El registro no existe." } }, 404);
    }
    return new Response(null, { status: 204 });
  } catch (error) {
    return handleError(error);
  }
}
