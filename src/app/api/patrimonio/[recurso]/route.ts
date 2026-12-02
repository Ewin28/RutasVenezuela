import { handleError, json, readJson } from "@/lib/http";
import { crearPatrimonio, parseRecurso } from "@/server/patrimonio";

export const dynamic = "force-dynamic";

type Contexto = { params: Promise<{ recurso: string }> };

export async function POST(request: Request, { params }: Contexto) {
  try {
    const { recurso } = await params;
    const creado = await crearPatrimonio(parseRecurso(recurso), await readJson(request));
    return json({ data: creado }, 201);
  } catch (error) {
    return handleError(error);
  }
}
