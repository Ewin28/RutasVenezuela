import { handleError, readJson } from "@/lib/http";
import { actualizarRecorridoGuiado, listarRecorridosGuiados } from "@/server/recorridos";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const visitante = new URL(request.url).searchParams.get("visitante");
    const data = await listarRecorridosGuiados(visitante);
    return Response.json({ data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const inicio = await actualizarRecorridoGuiado(body);
    const data = await listarRecorridosGuiados(body.visitante);
    return Response.json({ data, inicio }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleError(error);
  }
}
