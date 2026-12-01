import { handleError, json, readJson } from "@/lib/http";
import {
  actualizarMovilidad,
  eliminarMovilidad,
  obtenerMovilidad,
  parseRecurso,
} from "@/server/movilidad";

export const dynamic = "force-dynamic";

type Contexto = { params: Promise<{ recurso: string; codigo: string }> };

export async function GET(_request: Request, { params }: Contexto) {
  try {
    const { recurso, codigo } = await params;
    const registro = await obtenerMovilidad(parseRecurso(recurso), codigo);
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
    const { recurso, codigo } = await params;
    const actualizado = await actualizarMovilidad(
      parseRecurso(recurso),
      codigo,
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
    const { recurso, codigo } = await params;
    const borrado = await eliminarMovilidad(parseRecurso(recurso), codigo);
    if (!borrado) {
      return json({ error: { code: "not_found", message: "El registro no existe." } }, 404);
    }
    return new Response(null, { status: 204 });
  } catch (error) {
    return handleError(error);
  }
}
