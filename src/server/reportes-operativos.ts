import { db } from "@/lib/db";
import { fechaHaceDias, fechaHoy } from "@/lib/fechas";
import { ESTADOS_PARADA, MODALIDADES_PARADA } from "@/lib/movilidad-constantes";
import type {
  CatalogosReportesComerciales, ComercioReporte, EvaluacionReporte, ExperienciaReporte, ParadaReporte,
} from "@/lib/reportes-operativos";
import { fechaOpcional } from "@/server/fechas";
import { optionalString, requiredEnum, ValidationError } from "@/server/validation";

function periodo(search: URLSearchParams, dias: number) {
  const desde = fechaOpcional(search.get("desde"), "desde");
  const hasta = fechaOpcional(search.get("hasta"), "hasta");
  const inicio = desde ?? hasta ?? fechaHaceDias(dias);
  const fin = hasta ?? desde ?? fechaHoy();
  if (inicio > fin) throw new ValidationError("desde", "La fecha inicial no puede ser posterior a la final.");
  return [inicio, fin];
}

function dominio(search: URLSearchParams, clave: string, valores: readonly string[]) {
  const valor = search.get(clave);
  return valor ? requiredEnum(valor, clave, valores) : null;
}

export async function reporteExperiencias(search: URLSearchParams) {
  const [desde, hasta] = periodo(search, 0);
  const comercio = optionalString(search.get("comercio"), "comercio", 20) ?? null;
  return (await db.query<ExperienciaReporte>(
    "SELECT * FROM reporte_experiencias_vigentes($1::date,$2::date,$3::text)", [desde, hasta, comercio],
  )).rows;
}

export async function reporteEvaluaciones(search: URLSearchParams) {
  const [desde, hasta] = periodo(search, 29);
  const tipo = dominio(search, "tipo", ["Ruta", "Hito"]);
  return (await db.query<EvaluacionReporte>(
    "SELECT * FROM reporte_evaluaciones_seguridad($1::date,$2::date,$3::text)", [desde, hasta, tipo],
  )).rows;
}

export async function reporteParadas(search: URLSearchParams) {
  const estado = dominio(search, "estado", ESTADOS_PARADA);
  const modalidad = dominio(search, "modalidad", MODALIDADES_PARADA);
  return (await db.query<ParadaReporte>(
    "SELECT * FROM reporte_paradas_operativas($1::text,$2::text)", [estado, modalidad],
  )).rows;
}

export async function reporteComercios(search: URLSearchParams) {
  const fecha = fechaOpcional(search.get("fecha"), "fecha") ?? fechaHoy();
  const categoria = optionalString(search.get("categoria"), "categoria", 40) ?? null;
  return (await db.query<ComercioReporte>(
    "SELECT * FROM reporte_comercios_aliados($1::date,$2::text)", [fecha, categoria],
  )).rows;
}

export async function catalogosReportesComerciales(): Promise<CatalogosReportesComerciales> {
  const [comercios, categorias] = await Promise.all([
    db.query<CatalogosReportesComerciales["comercios"][number]>(
      "SELECT rif AS id, razon_social AS nombre FROM comercio ORDER BY razon_social",
    ),
    db.query<{ categoria: string }>(
      "SELECT DISTINCT categoria_comercial AS categoria FROM comercio ORDER BY categoria",
    ),
  ]);
  return { comercios: comercios.rows, categorias: categorias.rows.map(({ categoria }) => categoria) };
}
