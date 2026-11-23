import { handleError, json, readJson } from "@/lib/http";
import { decodeHitoClave } from "@/server/hito-key";
import { deleteHito, getHito, updateHito } from "@/server/hitos";

export const dynamic = "force-dynamic";

type Contexto = { params: Promise<{ clave: string }> };

export async function GET(_request: Request, { params }: Contexto) {
  try {
    const { clave } = await params;
    const hito = await getHito(decodeHitoClave(clave));
    if (!hito) {
      return json({ error: { code: "not_found", message: "El hito no existe." } }, 404);
    }
    return json({ data: hito });
  } catch (error) {
    return handleError(error);
  }
}

export async function PUT(request: Request, { params }: Contexto) {
  try {
    const { clave } = await params;
    const body = await readJson(request);
    const hito = await updateHito(decodeHitoClave(clave), body);
    if (!hito) {
      return json({ error: { code: "not_found", message: "El hito no existe." } }, 404);
    }
    return json({ data: hito });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, { params }: Contexto) {
  try {
    const { clave } = await params;
    const borrado = await deleteHito(decodeHitoClave(clave));
    if (!borrado) {
      return json({ error: { code: "not_found", message: "El hito no existe." } }, 404);
    }
    return new Response(null, { status: 204 });
  } catch (error) {
    return handleError(error);
  }
}
