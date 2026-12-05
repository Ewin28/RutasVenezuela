import { handleError, json, readJson } from "@/lib/http";
import { listarIncidencias, crearIncidencia } from "@/server/seguimiento";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    return json({ data: await listarIncidencias(new URL(request.url).searchParams) });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    return json({ data: await crearIncidencia(await readJson(request)) }, 201);
  } catch (error) {
    return handleError(error);
  }
}
