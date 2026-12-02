import { db } from "@/lib/db";
import { fechaHaceDias, fechaHoy } from "@/lib/fechas";
import { fechaOpcional } from "@/server/fechas";
import type { Queryable } from "@/server/queryable";
import { ValidationError, optionalString } from "@/server/validation";

// ---------------------------------------------------------------------------
// VA-06: observatorio de estadísticas. Agrega la afluencia por período y zona,
// el estado de conservación de los hitos y la demanda de servicios.
// ---------------------------------------------------------------------------

export type ObservatorioResumen = {
  recorridos: number;
  visitantes: number;
  visitas: number;
  evaluaciones: number;
  incidenciasActivas: number;
  calificacionPromedio: number | null;
};

export type ObservatorioSerie = {
  fecha: string;
  recorridos: number;
  visitantes: number;
  visitas: number;
  evaluaciones: number;
  incidencias: number;
};

export type ObservatorioZona = {
  zona: string;
  recorridos: number;
  visitantes: number;
  visitas: number;
};

export type ObservatorioConservacion = {
  estadoOperativo: string;
  hitos: number;
  calificacionPromedio: number | null;
  incidenciasActivas: number;
};

export type ObservatorioDemanda = {
  servicio: string;
  total: number;
};

export type ObservatorioDto = {
  periodo: { desde: string; hasta: string };
  resumen: ObservatorioResumen;
  serieDiaria: ObservatorioSerie[];
  afluenciaPorZona: ObservatorioZona[];
  conservacion: ObservatorioConservacion[];
  demandaServicios: ObservatorioDemanda[];
};

type FilaResumen = {
  recorridos: number;
  visitantes: number;
  visitas: number;
  evaluaciones: number;
  incidencias_activas: number;
  calificacion_promedio: number | null;
};

type FilaConservacion = {
  estado_operativo: string;
  hitos: number;
  calificacion_promedio: number | null;
  incidencias_activas: number;
};

export async function getObservatorio(
  filtros: { desde?: string; hasta?: string; estado?: string } = {},
  executor: Queryable = db,
): Promise<ObservatorioDto> {
  const desde = fechaOpcional(filtros.desde, "desde") ?? fechaHaceDias(29);
  const hasta = fechaOpcional(filtros.hasta, "hasta") ?? fechaHoy();
  if (desde > hasta) {
    throw new ValidationError(
      "desde",
      "La fecha inicial del observatorio no puede ser posterior a la final.",
    );
  }
  const estado = optionalString(filtros.estado, "estado", 60) ?? null;
  const parametros = [desde, hasta, estado];

  const [resumen, serie, zonas, conservacion, demanda] = await Promise.all([
    executor.query<FilaResumen>(
      `SELECT
         (SELECT count(*)::int FROM recorrido r
           WHERE r.fecha_hora::date BETWEEN $1::date AND $2::date
             AND ($3::text IS NULL OR r.estado_ruta = $3)) AS recorridos,
         (SELECT count(DISTINCT r.nro_documento)::int FROM recorrido r
           WHERE r.fecha_hora::date BETWEEN $1::date AND $2::date
             AND ($3::text IS NULL OR r.estado_ruta = $3)) AS visitantes,
         (SELECT count(*)::int FROM visita v
           WHERE v.fecha_hora::date BETWEEN $1::date AND $2::date
             AND ($3::text IS NULL OR v.nombre_estado = $3)) AS visitas,
         (SELECT count(*)::int FROM evaluacion e
           WHERE e.fecha_emision::date BETWEEN $1::date AND $2::date
             AND ($3::text IS NULL OR coalesce(e.nombre_estado, e.estado_ruta) = $3)) AS evaluaciones,
         (SELECT count(*)::int FROM incidencia i
           WHERE i.estado IN ('Preliminar', 'Activa')
             AND ($3::text IS NULL OR i.nombre_estado = $3)) AS incidencias_activas,
         (SELECT round(avg(e.calificacion), 2)::float8 FROM evaluacion e
           WHERE e.fecha_emision::date BETWEEN $1::date AND $2::date
             AND ($3::text IS NULL OR coalesce(e.nombre_estado, e.estado_ruta) = $3)) AS calificacion_promedio`,
      parametros,
    ),
    executor.query<ObservatorioSerie>(
      `WITH fechas AS (
         SELECT generate_series($1::date, $2::date, interval '1 day')::date AS fecha
       ),
       recorridos AS (
         SELECT r.fecha_hora::date AS fecha,
                count(*)::int AS recorridos,
                count(DISTINCT r.nro_documento)::int AS visitantes
           FROM recorrido r
          WHERE r.fecha_hora::date BETWEEN $1::date AND $2::date
            AND ($3::text IS NULL OR r.estado_ruta = $3)
          GROUP BY 1
       ),
       visitas AS (
         SELECT v.fecha_hora::date AS fecha, count(*)::int AS visitas
           FROM visita v
          WHERE v.fecha_hora::date BETWEEN $1::date AND $2::date
            AND ($3::text IS NULL OR v.nombre_estado = $3)
          GROUP BY 1
       ),
       evaluaciones AS (
         SELECT e.fecha_emision::date AS fecha, count(*)::int AS evaluaciones
           FROM evaluacion e
          WHERE e.fecha_emision::date BETWEEN $1::date AND $2::date
            AND ($3::text IS NULL OR coalesce(e.nombre_estado, e.estado_ruta) = $3)
          GROUP BY 1
       ),
       incidencias AS (
         SELECT i.fecha_hora_deteccion::date AS fecha, count(*)::int AS incidencias
           FROM incidencia i
          WHERE i.fecha_hora_deteccion::date BETWEEN $1::date AND $2::date
            AND ($3::text IS NULL OR i.nombre_estado = $3)
          GROUP BY 1
       )
       SELECT to_char(f.fecha, 'YYYY-MM-DD') AS fecha,
              coalesce(r.recorridos, 0) AS recorridos,
              coalesce(r.visitantes, 0) AS visitantes,
              coalesce(v.visitas, 0) AS visitas,
              coalesce(e.evaluaciones, 0) AS evaluaciones,
              coalesce(i.incidencias, 0) AS incidencias
         FROM fechas f
         LEFT JOIN recorridos r USING (fecha)
         LEFT JOIN visitas v USING (fecha)
         LEFT JOIN evaluaciones e USING (fecha)
         LEFT JOIN incidencias i USING (fecha)
        ORDER BY f.fecha`,
      parametros,
    ),
    executor.query<ObservatorioZona>(
      `WITH recorridos AS (
         SELECT r.estado_ruta AS zona,
                count(*)::int AS recorridos,
                count(DISTINCT r.nro_documento)::int AS visitantes
           FROM recorrido r
          WHERE r.fecha_hora::date BETWEEN $1::date AND $2::date
          GROUP BY 1
       ),
       visitas AS (
         SELECT v.nombre_estado AS zona, count(*)::int AS visitas
           FROM visita v
          WHERE v.fecha_hora::date BETWEEN $1::date AND $2::date
          GROUP BY 1
       )
       SELECT coalesce(r.zona, v.zona) AS zona,
              coalesce(r.recorridos, 0) AS recorridos,
              coalesce(r.visitantes, 0) AS visitantes,
              coalesce(v.visitas, 0) AS visitas
         FROM recorridos r
         FULL OUTER JOIN visitas v USING (zona)
        WHERE ($3::text IS NULL OR coalesce(r.zona, v.zona) = $3)
        ORDER BY coalesce(r.recorridos, 0) + coalesce(v.visitas, 0) DESC,
                 coalesce(r.zona, v.zona)`,
      parametros,
    ),
    executor.query<FilaConservacion>(
      `WITH incidencias AS (
         SELECT i.nombre_hito, i.nombre_parroquia, i.nombre_municipio, i.nombre_estado,
                count(*)::int AS activas
           FROM incidencia i
          WHERE i.estado IN ('Preliminar', 'Activa')
          GROUP BY 1, 2, 3, 4
       )
       SELECT h.estado_operativo,
              count(*)::int AS hitos,
              round(avg(h.calificacion_promedio), 2)::float8 AS calificacion_promedio,
              coalesce(sum(i.activas), 0)::int AS incidencias_activas
         FROM hito h
         LEFT JOIN incidencias i
           ON (i.nombre_hito, i.nombre_parroquia, i.nombre_municipio, i.nombre_estado)
            = (h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado)
        WHERE ($1::text IS NULL OR h.nombre_estado = $1)
        GROUP BY h.estado_operativo
        ORDER BY CASE h.estado_operativo
                   WHEN 'disponible' THEN 1
                   WHEN 'en restauración' THEN 2
                   WHEN 'clausurado temporalmente' THEN 3
                   ELSE 4
                 END`,
      [estado],
    ),
    executor.query<ObservatorioDemanda>(
      `SELECT 'Recorridos guiados' AS servicio,
              (SELECT count(*)::int FROM recorrido r
                WHERE r.fecha_hora::date BETWEEN $1::date AND $2::date
                  AND ($3::text IS NULL OR r.estado_ruta = $3)) AS total
       UNION ALL
       SELECT 'Visitas a hitos',
              (SELECT count(*)::int FROM visita v
                WHERE v.fecha_hora::date BETWEEN $1::date AND $2::date
                  AND ($3::text IS NULL OR v.nombre_estado = $3))
       UNION ALL
       SELECT 'Evaluaciones',
              (SELECT count(*)::int FROM evaluacion e
                WHERE e.fecha_emision::date BETWEEN $1::date AND $2::date
                  AND ($3::text IS NULL OR coalesce(e.nombre_estado, e.estado_ruta) = $3))
       UNION ALL
       SELECT 'Credenciales emitidas',
              (SELECT count(*)::int FROM credencial c
                WHERE c.fecha_hora_visita::date BETWEEN $1::date AND $2::date
                  AND ($3::text IS NULL OR c.nombre_estado = $3))
       UNION ALL
       SELECT 'Incidencias reportadas',
              (SELECT count(*)::int FROM incidencia i
                WHERE i.fecha_hora_deteccion::date BETWEEN $1::date AND $2::date
                  AND ($3::text IS NULL OR i.nombre_estado = $3))
       ORDER BY total DESC`,
      parametros,
    ),
  ]);

  const fila = resumen.rows[0];

  return {
    periodo: { desde, hasta },
    resumen: {
      recorridos: fila?.recorridos ?? 0,
      visitantes: fila?.visitantes ?? 0,
      visitas: fila?.visitas ?? 0,
      evaluaciones: fila?.evaluaciones ?? 0,
      incidenciasActivas: fila?.incidencias_activas ?? 0,
      calificacionPromedio: fila?.calificacion_promedio ?? null,
    },
    serieDiaria: serie.rows,
    afluenciaPorZona: zonas.rows,
    conservacion: conservacion.rows.map((item) => ({
      estadoOperativo: item.estado_operativo,
      hitos: item.hitos,
      calificacionPromedio: item.calificacion_promedio,
      incidenciasActivas: item.incidencias_activas,
    })),
    demandaServicios: demanda.rows,
  };
}
