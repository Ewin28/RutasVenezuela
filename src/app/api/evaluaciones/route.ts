import { handleError, json, readJson } from "@/lib/http";
import { listarEvaluaciones, crearEvaluacion } from "@/server/seguimiento";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    return json({ data: await listarEvaluaciones(new URL(request.url).searchParams) });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    return json({ data: await crearEvaluacion(await readJson(request)) }, 201);
  } catch (error) {
    return handleError(error);
  }
}
