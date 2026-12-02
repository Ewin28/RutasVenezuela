import { handleError, json } from "@/lib/http";
import {
  reporteAfluenciaRuta,
  reporteConservacionHitos,
  reporteGuiasCertificados,
  reporteIncidenciasZona,
} from "@/server/reportes";

export const dynamic = "force-dynamic";

type Contexto = { params: Promise<{ reporte: string }> };

export async function GET(request: Request, { params }: Contexto) {
  try {
    const { reporte } = await params;
    const search = new URL(request.url).searchParams;
    const texto = (clave: string) => search.get(clave) ?? undefined;

    switch (reporte) {
      case "r-01":
        return json({
          data: await reporteAfluenciaRuta({ desde: texto("desde"), hasta: texto("hasta") }),
        });
      case "r-02":
        return json({
          data: await reporteIncidenciasZona({
            estado: texto("estado"),
            municipio: texto("municipio"),
          }),
        });
      case "r-03":
        return json({
          data: await reporteConservacionHitos({
            estado: texto("estado"),
            parroquia: texto("parroquia"),
          }),
        });
      case "r-04":
        return json({
          data: await reporteGuiasCertificados({
            zona: texto("zona"),
            idioma: texto("idioma"),
            especialidad: texto("especialidad"),
          }),
        });
      default:
        return json(
          {
            error: {
              code: "not_found",
              message: `El reporte "${reporte}" no existe. Los reportes disponibles son r-01, r-02, r-03 y r-04.`,
            },
          },
          404,
        );
    }
  } catch (error) {
    return handleError(error);
  }
}
