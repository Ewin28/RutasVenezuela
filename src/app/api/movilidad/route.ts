import { handleError, json } from "@/lib/http";
import { listarMovilidad } from "@/server/movilidad";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const search = new URL(request.url).searchParams;
    return json({
      data: await listarMovilidad({
        estadoVia: search.get("estado") ?? undefined,
        tipoVia: search.get("tipo") ?? undefined,
        modalidadParada: search.get("modalidad") ?? undefined,
        viaParada: search.get("via") ?? undefined,
        estadoParada: search.get("estadoParada") ?? undefined,
      }),
    });
  } catch (error) {
    return handleError(error);
  }
}
