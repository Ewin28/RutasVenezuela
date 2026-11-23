import { handleError, json, readJson } from "@/lib/http";
import { createHito, listHitos } from "@/server/hitos";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const hitos = await listHitos({
      q: params.get("q") ?? undefined,
      parroquia: params.get("parroquia") ?? undefined,
      estadoOperativo: params.get("estado") ?? undefined,
      categoria: params.get("categoria") ?? undefined,
    });
    return json({ data: hitos });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const hito = await createHito(body);
    return json({ data: hito }, 201);
  } catch (error) {
    return handleError(error);
  }
}
