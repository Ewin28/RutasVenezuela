import { handleError, json } from "@/lib/http";
import {
  anclajesCercanos,
  comerciosAliadosEnRuta,
  experienciasVigentesEnRuta,
  hitosCoordenadaRepetida,
  incidenciasCriticasDeParada,
  secuenciaOrigenDestino,
  tiemposItinerario,
  visitantesActividadVerificada,
} from "@/server/consultas";

export const dynamic = "force-dynamic";

type Contexto = { params: Promise<{ consulta: string }> };

export async function GET(request: Request, { params }: Contexto) {
  try {
    const { consulta } = await params;
    const search = new URL(request.url).searchParams;
    const texto = (clave: string) => search.get(clave) ?? undefined;

    switch (consulta) {
      case "anclajes-cercanos":
        return json({
          data: await anclajesCercanos({
            latitud: texto("latitud"),
            longitud: texto("longitud"),
            elevacion: texto("elevacion"),
            radio: texto("radio"),
          }),
        });
      case "tiempos-itinerario":
        return json({
          data: await tiemposItinerario({
            nombre: texto("nombre"),
            municipio: texto("municipio"),
            estado: texto("estado"),
          }),
        });
      case "incidencias-parada":
        return json({ data: await incidenciasCriticasDeParada(texto("codigo")) });
      case "secuencia":
        return json({
          data: await secuenciaOrigenDestino({
            origen: texto("origen"),
            destino: texto("destino"),
          }),
        });
      case "coordenadas-repetidas":
        return json({ data: await hitosCoordenadaRepetida() });
      case "visitantes-verificados":
        return json({ data: await visitantesActividadVerificada() });
      case "comercios-en-ruta":
        return json({
          data: await comerciosAliadosEnRuta({
            nombre: texto("nombre"),
            municipio: texto("municipio"),
            estado: texto("estado"),
            fecha: texto("fecha"),
          }),
        });
      case "experiencias-en-ruta":
        return json({
          data: await experienciasVigentesEnRuta({
            nombre: texto("nombre"),
            municipio: texto("municipio"),
            estado: texto("estado"),
            fecha: texto("fecha"),
          }),
        });
      default:
        return json(
          {
            error: {
              code: "not_found",
              message: `La consulta "${consulta}" no existe.`,
            },
          },
          404,
        );
    }
  } catch (error) {
    return handleError(error);
  }
}
