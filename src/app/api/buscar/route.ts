import { handleError, json } from "@/lib/http";
import { buscarAvanzado } from "@/server/busqueda";
import { optionalNumber, optionalString } from "@/server/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const resultados = await buscarAvanzado({
      q: optionalString(params.get("q"), "q", 80),
      categoria: optionalString(params.get("categoria"), "categoria", 40),
      estadoOperativo: optionalString(params.get("estado"), "estado", 40),
      dia: optionalString(params.get("dia"), "dia", 10),
      hora: optionalString(params.get("hora"), "hora", 5),
      latitud: optionalNumber(params.get("lat"), "lat"),
      longitud: optionalNumber(params.get("lon"), "lon"),
      radioKm: optionalNumber(params.get("radio"), "radio"),
    });
    return json({ data: resultados });
  } catch (error) {
    return handleError(error);
  }
}
