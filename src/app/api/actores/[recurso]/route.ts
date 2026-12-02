import { handleError, json, readJson } from "@/lib/http";
import { crearActor, parseRecurso } from "@/server/actores";

export const dynamic = "force-dynamic";

type Contexto = { params: Promise<{ recurso: string }> };

export async function POST(request: Request, { params }: Contexto) {
  try {
    const { recurso } = await params;
    const creado = await crearActor(parseRecurso(recurso), await readJson(request));
    return json({ data: creado }, 201);
  } catch (error) {
    return handleError(error);
  }
}
