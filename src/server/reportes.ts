import { db } from "@/lib/db";
import { getCatalogos } from "@/server/catalogos";
import { fechaOpcional } from "@/server/fechas";
import type { Queryable } from "@/server/queryable";
import { optionalString, ValidationError } from "@/server/validation";

// ---------------------------------------------------------------------------
// Reportes R-01 a R-04. Cada consulta llama a la función de solo lectura que
// vive en db/02_schema.sql y normaliza la salida para la API y las pantallas.
// ---------------------------------------------------------------------------

export type AfluenciaRutaDto = {
  nombreRuta: string;
  municipioRuta: string;
  estadoRuta: string;
  totalRecorridos: number;
  visitantes: number;
  completados: number;
  horaPico: number | null;
  recorridosHoraPico: number | null;
  promedioDiario: number;
  variacionPorcentual: number | null;
};

export type IncidenciaZonaDto = {
  zona: string;
  nombreEstado: string;
  nombreMunicipio: string;
  nombreParroquia: string | null;
  severidad: string;
  incidenciasActivas: number;
  elementosAfectados: string;
  totalZona: number;
  promedioResolucionHoras: number | null;
};

export type ConservacionHitoDto = {
  nombreHito: string;
  nombreParroquia: string;
  nombreMunicipio: string;
  nombreEstado: string;
  estadoOperativo: string;
  calificacionPromedio: number | null;
  totalVisitas: number;
  totalEvaluaciones: number;
  incidenciasActivas: number;
  incidenciasCriticas: number;
  ultimaIncidencia: string | null;
  estadoConservacion: string;
};

export type GuiaCertificadoDto = {
  idGuia: string;
  rtn: string;
  licencia: string;
  acreditacion: string;
  zonaAsignada: string;
  tarifaHora: number;
  aniosTrayectoria: number;
  idiomas: string;
  especialidades: string;
  rutasAsignadas: number;
};

export type CatalogosReportesDto = {
  estados: string[];
  municipios: { nombreMunicipio: string; nombreEstado: string }[];
  parroquias: {
    nombreParroquia: string;
    nombreMunicipio: string;
    nombreEstado: string;
  }[];
  categorias: string[];
  zonasGuia: string[];
  idiomas: string[];
  especialidades: string[];
};

export async function reporteAfluenciaRuta(
  filtros: { desde?: string; hasta?: string } = {},
  executor: Queryable = db,
): Promise<AfluenciaRutaDto[]> {
  const desde = fechaOpcional(filtros.desde, "desde") ?? null;
  const hasta = fechaOpcional(filtros.hasta, "hasta") ?? null;
  if (desde && hasta && desde > hasta) {
    throw new ValidationError(
      "desde",
      "La fecha inicial del reporte no puede ser posterior a la final.",
    );
  }

  const resultado = await executor.query<AfluenciaRutaDto>(
    `SELECT nombre_ruta                  AS "nombreRuta",
            municipio_ruta               AS "municipioRuta",
            estado_ruta                  AS "estadoRuta",
            total_recorridos::int        AS "totalRecorridos",
            visitantes::int              AS "visitantes",
            completados::int             AS "completados",
            hora_pico                    AS "horaPico",
            recorridos_hora_pico::int    AS "recorridosHoraPico",
            promedio_diario::float8      AS "promedioDiario",
            variacion_porcentual::float8 AS "variacionPorcentual"
       FROM reporte_afluencia_ruta(
              COALESCE($1::date, (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas')::date - 29),
              COALESCE($2::date, (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas')::date)
            )`,
    [desde, hasta],
  );

  return resultado.rows;
}

export async function reporteIncidenciasZona(
  filtros: { estado?: string; municipio?: string } = {},
  executor: Queryable = db,
): Promise<IncidenciaZonaDto[]> {
  const estado = optionalString(filtros.estado, "estado", 60) ?? null;
  const municipio = optionalString(filtros.municipio, "municipio", 60) ?? null;

  const resultado = await executor.query<IncidenciaZonaDto>(
    `SELECT zona,
            nombre_estado                AS "nombreEstado",
            nombre_municipio             AS "nombreMunicipio",
            nombre_parroquia             AS "nombreParroquia",
            severidad,
            incidencias_activas::int     AS "incidenciasActivas",
            elementos_afectados          AS "elementosAfectados",
            total_zona::int              AS "totalZona",
            promedio_resolucion_horas::float8 AS "promedioResolucionHoras"
       FROM reporte_incidencias_zona($1::text, $2::text)`,
    [estado, municipio],
  );

  return resultado.rows;
}

export async function reporteConservacionHitos(
  filtros: { estado?: string; parroquia?: string } = {},
  executor: Queryable = db,
): Promise<ConservacionHitoDto[]> {
  const estado = optionalString(filtros.estado, "estado", 60) ?? null;
  const parroquia = optionalString(filtros.parroquia, "parroquia", 60) ?? null;

  const resultado = await executor.query<ConservacionHitoDto>(
    `SELECT nombre_hito              AS "nombreHito",
            nombre_parroquia         AS "nombreParroquia",
            nombre_municipio         AS "nombreMunicipio",
            nombre_estado            AS "nombreEstado",
            estado_operativo         AS "estadoOperativo",
            calificacion_promedio::float8 AS "calificacionPromedio",
            total_visitas::int       AS "totalVisitas",
            total_evaluaciones::int  AS "totalEvaluaciones",
            incidencias_activas::int AS "incidenciasActivas",
            incidencias_criticas::int AS "incidenciasCriticas",
            to_char(ultima_incidencia, 'YYYY-MM-DD HH24:MI') AS "ultimaIncidencia",
            estado_conservacion      AS "estadoConservacion"
       FROM reporte_conservacion_hitos($1::text, $2::text)`,
    [estado, parroquia],
  );

  return resultado.rows;
}

export async function reporteGuiasCertificados(
  filtros: { zona?: string; idioma?: string; especialidad?: string } = {},
  executor: Queryable = db,
): Promise<GuiaCertificadoDto[]> {
  const zona = optionalString(filtros.zona, "zona", 60) ?? null;
  const idioma = optionalString(filtros.idioma, "idioma", 40) ?? null;
  const especialidad = optionalString(filtros.especialidad, "especialidad", 60) ?? null;

  const resultado = await executor.query<GuiaCertificadoDto>(
    `SELECT id_guia                 AS "idGuia",
            rtn,
            licencia,
            acreditacion,
            zona_asignada           AS "zonaAsignada",
            tarifa_hora::float8     AS "tarifaHora",
            anios_trayectoria       AS "aniosTrayectoria",
            idiomas,
            especialidades,
            rutas_asignadas::int    AS "rutasAsignadas"
       FROM reporte_guias_certificados($1::text, $2::text, $3::text)`,
    [zona, idioma, especialidad],
  );

  return resultado.rows;
}

export async function getCatalogosReportes(
  executor: Queryable = db,
): Promise<CatalogosReportesDto> {
  const [base, zonas, idiomas, especialidades] = await Promise.all([
    getCatalogos(executor),
    executor.query<{ zona: string }>(
      "SELECT DISTINCT zona_asignada AS zona FROM guia ORDER BY zona_asignada",
    ),
    executor.query<{ idioma: string }>(
      "SELECT DISTINCT idioma FROM guia_idioma ORDER BY idioma",
    ),
    executor.query<{ especialidad: string }>(
      "SELECT DISTINCT especialidad FROM guia_especialidad ORDER BY especialidad",
    ),
  ]);

  return {
    ...base,
    zonasGuia: zonas.rows.map((fila) => fila.zona),
    idiomas: idiomas.rows.map((fila) => fila.idioma),
    especialidades: especialidades.rows.map((fila) => fila.especialidad),
  };
}
