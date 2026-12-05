import { handleError, json, readJson } from "@/lib/http";
import { listarCredenciales, guardarCredencial } from "@/server/comercial";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    return json({ data: await listarCredenciales(new URL(request.url).searchParams) });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const resultado = await guardarCredencial(await readJson(request));
    return Response.json(resultado, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleError(error);
  }
}
