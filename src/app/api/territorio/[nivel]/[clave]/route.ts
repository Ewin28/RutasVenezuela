import { handleError, json, readJson } from "@/lib/http";
import {
  actualizarTerritorio,
  eliminarTerritorio,
  parseNivel,
} from "@/server/territorio";

export const dynamic = "force-dynamic";

type Contexto = { params: Promise<{ nivel: string; clave: string }> };

export async function PUT(request: Request, { params }: Contexto) {
  try {
    const { nivel, clave } = await params;
    const actualizado = await actualizarTerritorio(
      parseNivel(nivel),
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
    const { nivel, clave } = await params;
    const borrado = await eliminarTerritorio(parseNivel(nivel), clave);
    if (!borrado) {
      return json({ error: { code: "not_found", message: "El registro no existe." } }, 404);
    }
    return new Response(null, { status: 204 });
  } catch (error) {
    return handleError(error);
  }
}
