import { db } from "@/lib/db";
import { DIAS_SEMANA, ESTADOS_OPERATIVOS } from "@/lib/hitos-constantes";
import { encodeHitoClave } from "@/server/hito-key";
import type { Queryable } from "@/server/queryable";
import {
  ValidationError,
  optionalNumber,
  optionalString,
  requiredEnum,
} from "@/server/validation";

// ---------------------------------------------------------------------------
// VA-01: búsqueda avanzada de hitos y rutas. Filtros combinados por nombre,
// categoría, estado operativo y disponibilidad horaria, más radio geográfico.
// Los resultados se ordenan por relevancia y cercanía.
// ---------------------------------------------------------------------------

export type BusquedaHitoDto = {
  id: string;
  nombre: string;
  parroquia: string;
  municipio: string;
  estado: string;
  estadoOperativo: string;
  categorias: string[];
  horario: string;
  calificacionPromedio: number | null;
  distanciaKm: number | null;
  relevancia: number;
};

export type BusquedaRutaDto = {
  id: string;
  nombre: string;
  municipio: string;
  estado: string;
  tipo: string;
  duracionMin: number;
  mejorHorario: string;
  dificultad: string;
  categorias: string[];
  guias: string[];
  distanciaKm: number | null;
  relevancia: number;
};

export type BusquedaDto = {
  hitos: BusquedaHitoDto[];
  rutas: BusquedaRutaDto[];
};

export type BusquedaFiltros = {
  q?: string;
  categoria?: string;
  estadoOperativo?: string;
  dia?: string;
  hora?: string;
  latitud?: number;
  longitud?: number;
  radioKm?: number;
};

type FilaHito = {
  nombre_hito: string;
  nombre_parroquia: string;
  nombre_municipio: string;
  nombre_estado: string;
  estado_operativo: string;
  calificacion_promedio: number | null;
  horarios: { dia: string; apertura: string; cierre: string }[];
  categorias: string[];
  relevancia: number;
  distancia: number | null;
};

type FilaRuta = {
  nombre_ruta: string;
  municipio_ruta: string;
  estado_ruta: string;
  tipo: string;
  duracion_estimada: number;
  mejor_horario: string;
  nivel_dificultad: string;
  categorias: string[];
  guias: string[];
  puntos: { lat: number; lon: number }[];
  relevancia: number;
};

const ORDEN_DIAS = `
  CASE hh.dia
    WHEN 'lunes'     THEN 1
    WHEN 'martes'    THEN 2
    WHEN 'miércoles' THEN 3
    WHEN 'jueves'    THEN 4
    WHEN 'viernes'   THEN 5
    WHEN 'sábado'    THEN 6
    WHEN 'domingo'   THEN 7
  END
`;

const HAVERSINE = (latColumna: string, lonColumna: string) => `
  6371 * 2 * asin(sqrt(
    power(sin(radians(${latColumna} - p.lat) / 2), 2) +
    cos(radians(p.lat)) * cos(radians(${latColumna})) *
    power(sin(radians(${lonColumna} - p.lon) / 2), 2)
  ))
`;

function distanciaKm(
  latitud: number,
  longitud: number,
  otraLatitud: number,
  otraLongitud: number,
): number {
  const rad = Math.PI / 180;
  const dLat = (otraLatitud - latitud) * rad;
  const dLon = (otraLongitud - longitud) * rad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(latitud * rad) * Math.cos(otraLatitud * rad) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

function horarioLegible(horarios: FilaHito["horarios"]): string {
  if (horarios.length === 0) return "Libre acceso";
  return horarios
    .map((horario) => `${horario.dia.slice(0, 3)} ${horario.apertura}–${horario.cierre}`)
    .join(" · ");
}

export async function buscarAvanzado(
  filtros: BusquedaFiltros = {},
  executor: Queryable = db,
): Promise<BusquedaDto> {
  const q = optionalString(filtros.q, "q", 80) ?? null;
  const categoria = optionalString(filtros.categoria, "categoria", 40) ?? null;
  const estadoOperativo = filtros.estadoOperativo
    ? requiredEnum(filtros.estadoOperativo, "estado", ESTADOS_OPERATIVOS)
    : null;

  const dia = filtros.dia ? optionalString(filtros.dia, "dia", 10)?.toLowerCase() : undefined;
  if (dia && !DIAS_SEMANA.includes(dia as (typeof DIAS_SEMANA)[number])) {
    throw new ValidationError(
      "dia",
      `El día debe ser uno de: ${DIAS_SEMANA.join(", ")}.`,
    );
  }
  const hora = optionalString(filtros.hora, "hora", 5);
  if (hora && !/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) {
    throw new ValidationError("hora", "La hora debe tener el formato HH:MM (24 horas).");
  }
  if (hora && !dia) {
    throw new ValidationError("dia", "Para filtrar por hora también indicá el día.");
  }

  const latitud = optionalNumber(filtros.latitud, "lat");
  const longitud = optionalNumber(filtros.longitud, "lon");
  const radioKm = optionalNumber(filtros.radioKm, "radio");
  const conRadio = latitud !== undefined || longitud !== undefined || radioKm !== undefined;
  if (conRadio) {
    if (latitud === undefined || longitud === undefined || radioKm === undefined) {
      throw new ValidationError(
        "radio",
        "Para buscar por cercanía indicá latitud, longitud y radio.",
      );
    }
    if (latitud < -90 || latitud > 90) {
      throw new ValidationError("lat", "La latitud debe estar entre -90 y 90.");
    }
    if (longitud < -180 || longitud > 180) {
      throw new ValidationError("lon", "La longitud debe estar entre -180 y 180.");
    }
    if (radioKm <= 0) {
      throw new ValidationError("radio", "El radio debe ser mayor que cero.");
    }
  }

  const parametros = [
    q,
    categoria,
    estadoOperativo,
    dia ?? null,
    hora ?? null,
    latitud ?? null,
    longitud ?? null,
    radioKm ?? null,
  ];

  const [hitos, rutas] = await Promise.all([
    executor.query<FilaHito>(
      `WITH parametros AS (
         SELECT $1::text AS q, $2::text AS categoria, $3::text AS estado,
                $4::text AS dia, $5::time AS hora,
                $6::float8 AS lat, $7::float8 AS lon, $8::float8 AS radio
       ),
       base AS (
         SELECT h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado,
                h.estado_operativo,
                h.calificacion_promedio::float8 AS calificacion_promedio,
                CASE
                  WHEN p.q IS NULL THEN 1
                  WHEN h.nombre_hito ILIKE p.q || '%' THEN 3
                  WHEN h.nombre_hito ILIKE '%' || p.q || '%' THEN 2
                  ELSE 0
                END AS relevancia,
                CASE WHEN p.lat IS NULL OR p.lon IS NULL THEN NULL
                     ELSE ${HAVERSINE("h.latitud", "h.longitud")}
                END AS distancia,
                COALESCE((
                  SELECT json_agg(json_build_object(
                           'dia',      initcap(hh.dia),
                           'apertura', to_char(hh.apertura, 'HH24:MI'),
                           'cierre',   to_char(hh.cierre, 'HH24:MI')
                         ) ORDER BY ${ORDEN_DIAS})
                    FROM hito_horario hh
                   WHERE (hh.nombre_hito, hh.nombre_parroquia, hh.nombre_municipio, hh.nombre_estado)
                       = (h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado)
                ), '[]'::json) AS horarios,
                ARRAY(
                  SELECT hc.nombre_categoria
                    FROM hito_categoria hc
                   WHERE (hc.nombre_hito, hc.nombre_parroquia, hc.nombre_municipio, hc.nombre_estado)
                       = (h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado)
                   ORDER BY hc.nombre_categoria
                ) AS categorias
           FROM hito h CROSS JOIN parametros p
          WHERE (p.q IS NULL OR h.nombre_hito ILIKE '%' || p.q || '%')
            AND (p.categoria IS NULL OR EXISTS (
                  SELECT 1 FROM hito_categoria hc
                   WHERE (hc.nombre_hito, hc.nombre_parroquia, hc.nombre_municipio, hc.nombre_estado)
                       = (h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado)
                     AND hc.nombre_categoria = p.categoria))
            AND (p.estado IS NULL OR h.estado_operativo = p.estado)
            AND (p.dia IS NULL OR h.libre_acceso OR EXISTS (
                  SELECT 1 FROM hito_horario hh
                   WHERE (hh.nombre_hito, hh.nombre_parroquia, hh.nombre_municipio, hh.nombre_estado)
                       = (h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado)
                     AND hh.dia = p.dia
                     AND (p.hora IS NULL OR p.hora BETWEEN hh.apertura AND hh.cierre)))
       )
       SELECT * FROM base
        WHERE (SELECT radio FROM parametros) IS NULL
           OR distancia <= (SELECT radio FROM parametros)
        ORDER BY relevancia DESC, distancia ASC NULLS LAST,
                 calificacion_promedio DESC NULLS LAST, nombre_hito`,
      parametros,
    ),
    executor.query<FilaRuta>(
      `WITH parametros AS (
         SELECT $1::text AS q, $2::text AS categoria, $3::text AS estado,
                $4::text AS dia, $5::time AS hora
       )
       SELECT r.nombre_ruta, r.municipio_ruta, r.estado_ruta, r.tipo,
              r.duracion_estimada,
              to_char(r.mejor_horario_inicio, 'HH24:MI') AS mejor_horario,
              r.nivel_dificultad,
              CASE
                WHEN p.q IS NULL THEN 1
                WHEN r.nombre_ruta ILIKE p.q || '%' THEN 3
                WHEN r.nombre_ruta ILIKE '%' || p.q || '%' THEN 2
                ELSE 0
              END AS relevancia,
              ARRAY(
                SELECT rc.nombre_categoria
                  FROM ruta_categoria rc
                 WHERE (rc.nombre_ruta, rc.municipio_ruta, rc.estado_ruta)
                     = (r.nombre_ruta, r.municipio_ruta, r.estado_ruta)
                 ORDER BY rc.nombre_categoria
              ) AS categorias,
              ARRAY(
                SELECT rg.id_guia
                  FROM ruta_guia rg
                 WHERE (rg.nombre_ruta, rg.municipio_ruta, rg.estado_ruta)
                     = (r.nombre_ruta, r.municipio_ruta, r.estado_ruta)
                 ORDER BY rg.id_guia
              ) AS guias,
              COALESCE((
                SELECT json_agg(json_build_object(
                         'lat', COALESCE(h.latitud, s.latitud),
                         'lon', COALESCE(h.longitud, s.longitud)
                       ))
                  FROM ruta_punto rp
                  LEFT JOIN hito h
                    ON (h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado)
                     = (rp.nombre_hito, rp.nombre_parroquia, rp.nombre_municipio, rp.nombre_estado)
                  LEFT JOIN parada s ON s.codigo_oficial = rp.codigo_oficial
                 WHERE (rp.nombre_ruta, rp.municipio_ruta, rp.estado_ruta)
                     = (r.nombre_ruta, r.municipio_ruta, r.estado_ruta)
              ), '[]'::json) AS puntos
         FROM ruta r CROSS JOIN parametros p
        WHERE (p.q IS NULL OR r.nombre_ruta ILIKE '%' || p.q || '%')
          AND (p.categoria IS NULL OR EXISTS (
                SELECT 1 FROM ruta_categoria rc
                 WHERE (rc.nombre_ruta, rc.municipio_ruta, rc.estado_ruta)
                     = (r.nombre_ruta, r.municipio_ruta, r.estado_ruta)
                   AND rc.nombre_categoria = p.categoria))
          AND (p.estado IS NULL OR EXISTS (
                SELECT 1
                  FROM ruta_punto rp
                  JOIN hito h
                    ON (h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado)
                     = (rp.nombre_hito, rp.nombre_parroquia, rp.nombre_municipio, rp.nombre_estado)
                 WHERE (rp.nombre_ruta, rp.municipio_ruta, rp.estado_ruta)
                     = (r.nombre_ruta, r.municipio_ruta, r.estado_ruta)
                   AND h.estado_operativo = p.estado))
          AND (p.dia IS NULL OR NOT EXISTS (
                SELECT 1
                  FROM ruta_punto rp
                  JOIN hito h
                    ON (h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado)
                     = (rp.nombre_hito, rp.nombre_parroquia, rp.nombre_municipio, rp.nombre_estado)
                 WHERE (rp.nombre_ruta, rp.municipio_ruta, rp.estado_ruta)
                     = (r.nombre_ruta, r.municipio_ruta, r.estado_ruta)
                   AND NOT h.libre_acceso
                   AND NOT EXISTS (
                     SELECT 1 FROM hito_horario hh
                      WHERE (hh.nombre_hito, hh.nombre_parroquia, hh.nombre_municipio, hh.nombre_estado)
                          = (h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado)
                        AND hh.dia = p.dia
                        AND (p.hora IS NULL OR p.hora BETWEEN hh.apertura AND hh.cierre))))
        ORDER BY relevancia DESC, r.nombre_ruta`,
      parametros.slice(0, 5),
    ),
  ]);

  const resultadosHitos: BusquedaHitoDto[] = hitos.rows.map((fila) => ({
    id: encodeHitoClave({
      nombre: fila.nombre_hito,
      parroquia: fila.nombre_parroquia,
      municipio: fila.nombre_municipio,
      estado: fila.nombre_estado,
    }),
    nombre: fila.nombre_hito,
    parroquia: fila.nombre_parroquia,
    municipio: fila.nombre_municipio,
    estado: fila.nombre_estado,
    estadoOperativo: fila.estado_operativo,
    categorias: fila.categorias,
    horario: horarioLegible(fila.horarios),
    calificacionPromedio: fila.calificacion_promedio,
    distanciaKm: fila.distancia === null ? null : Number(fila.distancia.toFixed(2)),
    relevancia: fila.relevancia,
  }));

  const resultadosRutas: BusquedaRutaDto[] = rutas.rows
    .map((fila) => {
      const distancias =
        conRadio && latitud !== undefined && longitud !== undefined
          ? fila.puntos
              .filter((punto) => punto.lat !== null && punto.lon !== null)
              .map((punto) =>
                distanciaKm(latitud, longitud, Number(punto.lat), Number(punto.lon)),
              )
          : [];
      return {
        id: JSON.stringify([fila.nombre_ruta, fila.municipio_ruta, fila.estado_ruta]),
        nombre: fila.nombre_ruta,
        municipio: fila.municipio_ruta,
        estado: fila.estado_ruta,
        tipo: fila.tipo,
        duracionMin: fila.duracion_estimada,
        mejorHorario: fila.mejor_horario,
        dificultad: fila.nivel_dificultad,
        categorias: fila.categorias,
        guias: fila.guias,
        distanciaKm:
          conRadio && distancias.length > 0
            ? Number(Math.min(...distancias).toFixed(2))
            : null,
        relevancia: fila.relevancia,
      };
    })
    .filter(
      (ruta) =>
        !conRadio ||
        (ruta.distanciaKm !== null && radioKm !== undefined && ruta.distanciaKm <= radioKm),
    )
    .sort(
      (a, b) =>
        b.relevancia - a.relevancia ||
        (a.distanciaKm ?? Number.POSITIVE_INFINITY) -
          (b.distanciaKm ?? Number.POSITIVE_INFINITY) ||
        a.nombre.localeCompare(b.nombre, "es"),
    );

  return { hitos: resultadosHitos, rutas: resultadosRutas };
}
