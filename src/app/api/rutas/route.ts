import { handleError, json, readJson } from "@/lib/http";
import { guardarRuta, listRutas } from "@/server/rutas";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const search = new URL(request.url).searchParams;
    return json({
      data: await listRutas({
        tipo: search.get("tipo") ?? undefined,
        municipio: search.get("municipio") ?? undefined,
        categoria: search.get("categoria") ?? undefined,
      }),
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    return json({ data: await guardarRuta(await readJson(request)) }, 201);
  } catch (error) {
    return handleError(error);
  }
}
