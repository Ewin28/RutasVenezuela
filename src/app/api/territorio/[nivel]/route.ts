import { handleError, json, readJson } from "@/lib/http";
import { crearTerritorio, parseNivel } from "@/server/territorio";

export const dynamic = "force-dynamic";

type Contexto = { params: Promise<{ nivel: string }> };

export async function POST(request: Request, { params }: Contexto) {
  try {
    const { nivel } = await params;
    const creado = await crearTerritorio(parseNivel(nivel), await readJson(request));
    return json({ data: creado }, 201);
  } catch (error) {
    return handleError(error);
  }
}
