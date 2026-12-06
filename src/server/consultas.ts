import { db } from "@/lib/db";
import { decodeHitoClave, type HitoClave } from "@/server/hito-key";
import type { Queryable } from "@/server/queryable";
import { ValidationError, requiredNumber, requiredString } from "@/server/validation";

/**
 * Consultas del enunciado y de la Primera Entrega que no existían: C-01 y P-10
 * (anclajes AR cercanos), C-03 (tiempos de llegada), C-04 (incidencias críticas de
 * una parada), C-07 (secuencia origen → destino) y P-09 (hitos con la misma
 * coordenada). Cada una llama a la función de solo lectura de db/02_schema.sql.
 */

export type AnclajeCercanoDto = {
  codigo: string;
  nombreHito: string;
  nombreParroquia: string;
  nombreMunicipio: string;
  nombreEstado: string;
  idRecurso3d: string;
  radioActivacion: number;
  distanciaMetros: number;
  diferenciaAltitud: number | null;
};

export type TiempoItinerarioDto = {
  orden: number;
  clase: string;
  nombre: string;
  distanciaKm: number;
  minutos: number;
};

export type IncidenciaParadaDto = {
  nroReporte: number;
  via: string;
  narrativa: string;
  severidad: string;
  estado: string;
  fechaDeteccion: string;
  fechaEstimadaResolucion: string;
};

export type SecuenciaDto = {
  nombreRuta: string;
  municipioRuta: string;
  estadoRuta: string;
  orden: number;
  clase: string;
  nombre: string;
};

export type CoordenadaRepetidaDto = {
  latitud: string;
  longitud: string;
  cantidad: number;
  hitos: string;
};

export type VisitanteVerificadoDto = {
  documento: string;
  nombre: string;
  recorridosCompletados: number;
  hitosVerificados: number;
  evaluaciones: number;
};

export type ComercioEnRutaDto = {
  rif: string;
  razonSocial: string;
  categoriaComercial: string;
  aforo: number;
  experienciasVigentes: number;
};

export type ExperienciaEnRutaDto = {
  id: number;
  titulo: string;
  activacion: string;
  vencimiento: string;
  precio: number;
  cupo: number;
  descuento: number;
  codigo: string | null;
  comercio: string | null;
};

function enRango(valor: number, minimo: number, maximo: number, campo: string): number {
  if (valor < minimo || valor > maximo) {
    throw new ValidationError(
      campo,
      `El campo "${campo}" debe estar entre ${minimo} y ${maximo}.`,
    );
  }
  return valor;
}

export async function anclajesCercanos(
  entrada: {
    latitud: unknown;
    longitud: unknown;
    elevacion?: unknown;
    radio?: unknown;
  },
  executor: Queryable = db,
): Promise<AnclajeCercanoDto[]> {
  const latitud = enRango(requiredNumber(entrada.latitud, "latitud"), -90, 90, "latitud");
  const longitud = enRango(
    requiredNumber(entrada.longitud, "longitud"),
    -180,
    180,
    "longitud",
  );
  const elevacion =
    entrada.elevacion === undefined || entrada.elevacion === null || entrada.elevacion === ""
      ? null
      : requiredNumber(entrada.elevacion, "elevacion");
  const radio =
    entrada.radio === undefined || entrada.radio === null || entrada.radio === ""
      ? null
      : requiredNumber(entrada.radio, "radio");
  if (radio !== null && radio <= 0) {
    throw new ValidationError("radio", "El radio debe ser mayor que cero.");
  }

  const { rows } = await executor.query<AnclajeCercanoDto>(
    `SELECT codigo, nombre_hito AS "nombreHito", nombre_parroquia AS "nombreParroquia",
            nombre_municipio AS "nombreMunicipio", nombre_estado AS "nombreEstado",
            id_recurso_3d AS "idRecurso3d", radio_activacion AS "radioActivacion",
            distancia_metros AS "distanciaMetros", diferencia_altitud AS "diferenciaAltitud"
       FROM anclajes_cercanos($1, $2, $3, $4)`,
    [latitud, longitud, elevacion, radio],
  );
  return rows;
}

export async function tiemposItinerario(
  entrada: { nombre: unknown; municipio: unknown; estado: unknown },
  executor: Queryable = db,
): Promise<TiempoItinerarioDto[]> {
  const nombre = requiredString(entrada.nombre, "nombre", 80);
  const municipio = requiredString(entrada.municipio, "municipio", 60);
  const estado = requiredString(entrada.estado, "estado", 60);

  const { rows } = await executor.query<TiempoItinerarioDto>(
    `SELECT orden, clase, nombre, distancia_km AS "distanciaKm", minutos
       FROM tiempos_itinerario($1, $2, $3)`,
    [nombre, municipio, estado],
  );
  return rows;
}

export async function incidenciasCriticasDeParada(
  codigo: unknown,
  executor: Queryable = db,
): Promise<IncidenciaParadaDto[]> {
  const clave = requiredString(codigo, "codigo", 30);
  const { rows } = await executor.query<IncidenciaParadaDto>(
    `SELECT nro_reporte AS "nroReporte", via, narrativa, severidad, estado,
            to_char(fecha_deteccion, 'YYYY-MM-DD HH24:MI') AS "fechaDeteccion",
            to_char(fecha_estimada_resolucion, 'YYYY-MM-DD HH24:MI') AS "fechaEstimadaResolucion"
       FROM incidencias_criticas_de_parada($1)`,
    [clave],
  );
  return rows;
}

export async function secuenciaOrigenDestino(
  entrada: { origen: unknown; destino: unknown },
  executor: Queryable = db,
): Promise<SecuenciaDto[]> {
  const origen: HitoClave = decodeHitoClave(requiredString(entrada.origen, "origen", 400));
  const destino: HitoClave = decodeHitoClave(requiredString(entrada.destino, "destino", 400));

  const { rows } = await executor.query<SecuenciaDto>(
    `SELECT nombre_ruta AS "nombreRuta", municipio_ruta AS "municipioRuta",
            estado_ruta AS "estadoRuta", orden, clase, nombre
       FROM secuencia_origen_destino($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      origen.nombre,
      origen.parroquia,
      origen.municipio,
      origen.estado,
      destino.nombre,
      destino.parroquia,
      destino.municipio,
      destino.estado,
    ],
  );
  return rows;
}

export async function hitosCoordenadaRepetida(
  executor: Queryable = db,
): Promise<CoordenadaRepetidaDto[]> {
  const { rows } = await executor.query<CoordenadaRepetidaDto>(
    `SELECT latitud::text AS latitud, longitud::text AS longitud, cantidad, hitos
       FROM hitos_coordenada_repetida()`,
  );
  return rows;
}

function fechaOpcional(valor: unknown): string | null {
  if (valor === undefined || valor === null || valor === "") return null;
  const fecha = requiredString(valor, "fecha", 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    throw new ValidationError("fecha", "La fecha debe tener el formato AAAA-MM-DD.");
  }
  return fecha;
}

export async function visitantesActividadVerificada(
  executor: Queryable = db,
): Promise<VisitanteVerificadoDto[]> {
  const { rows } = await executor.query<VisitanteVerificadoDto>(
    `SELECT documento, nombre,
            recorridos_completados AS "recorridosCompletados",
            hitos_verificados AS "hitosVerificados", evaluaciones
       FROM visitantes_actividad_verificada()`,
  );
  return rows;
}

export async function comerciosAliadosEnRuta(
  entrada: { nombre: unknown; municipio: unknown; estado: unknown; fecha?: unknown },
  executor: Queryable = db,
): Promise<ComercioEnRutaDto[]> {
  const nombre = requiredString(entrada.nombre, "nombre", 80);
  const municipio = requiredString(entrada.municipio, "municipio", 60);
  const estado = requiredString(entrada.estado, "estado", 60);
  const fecha = fechaOpcional(entrada.fecha);
  const { rows } = await executor.query<ComercioEnRutaDto>(
    `SELECT rif, razon_social AS "razonSocial", categoria_comercial AS "categoriaComercial",
            aforo, experiencias_vigentes AS "experienciasVigentes"
       FROM comercios_aliados_en_ruta($1, $2, $3, $4::date)
      ORDER BY "razonSocial"`,
    [nombre, municipio, estado, fecha],
  );
  return rows;
}

export async function experienciasVigentesEnRuta(
  entrada: { nombre: unknown; municipio: unknown; estado: unknown; fecha?: unknown },
  executor: Queryable = db,
): Promise<ExperienciaEnRutaDto[]> {
  const nombre = requiredString(entrada.nombre, "nombre", 80);
  const municipio = requiredString(entrada.municipio, "municipio", 60);
  const estado = requiredString(entrada.estado, "estado", 60);
  const fecha = fechaOpcional(entrada.fecha);
  const { rows } = await executor.query<ExperienciaEnRutaDto>(
    `SELECT id_experiencia AS id, titulo,
            fecha_activacion::text AS activacion, fecha_vencimiento::text AS vencimiento,
            precio_total AS precio, cupo_max AS cupo, porcentaje_descuento AS descuento,
            codigo_promocional AS codigo, comercio
       FROM experiencias_vigentes_en_ruta($1, $2, $3, $4::date)
      ORDER BY activacion, titulo`,
    [nombre, municipio, estado, fecha],
  );
  return rows;
}
