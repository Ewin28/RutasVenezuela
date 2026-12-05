import { handleError, json, readJson } from "@/lib/http";
import { listarExperiencias, guardarExperiencia } from "@/server/comercial";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    return json({ data: await listarExperiencias(new URL(request.url).searchParams) });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    return json({ data: await guardarExperiencia(await readJson(request)) }, 201);
  } catch (error) {
    return handleError(error);
  }
}
