import { db, withTransaction } from "@/lib/db";
import { RECURSOS_PATRIMONIO } from "@/lib/patrimonio-constantes";
import {
  decodeHitoClave,
  encodeHitoClave,
  type HitoClave,
} from "@/server/hito-key";
import type { Queryable } from "@/server/queryable";
import {
  ValidationError,
  optionalString,
  requiredNumber,
  requiredString,
} from "@/server/validation";

export const RECURSOS = RECURSOS_PATRIMONIO;
export type Recurso = (typeof RECURSOS)[number];

const SEPARADOR = "~";
const MAXIMO_NOMBRE_EVENTO = 100;
const MAXIMO_CODIGO = 40;
const MAXIMO_RECURSO_3D = 120;
const MAXIMO_DESCRIPCION = 2000;
const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}$/;

export type HitoOpcion = { id: string; etiqueta: string };

export type EventoDto = {
  id: string;
  nombreEvento: string;
  hitoId: string;
  hitoEtiqueta: string;
  fechaInicio: string;
  fechaFin: string;
  descripcion: string | null;
};

export type PuntoDto = {
  id: string;
  codigo: string;
  hitoId: string;
  hitoEtiqueta: string;
  idRecurso3d: string;
  escala: string;
  radioActivacion: string;
  latitud: string;
  longitud: string;
  altitud: string;
  azimut: string;
  inclinacion: string;
  rotacion: string;
};

export type PatrimonioDto = {
  eventos: EventoDto[];
  puntos: PuntoDto[];
  hitos: HitoOpcion[];
};

type FilaEvento = {
  nombre_evento: string;
  nombre_hito: string;
  nombre_parroquia: string;
  nombre_municipio: string;
  nombre_estado: string;
  fecha_inicio: string;
  fecha_fin: string;
  descripcion: string | null;
};

type FilaPunto = {
  codigo: string;
  nombre_hito: string;
  nombre_parroquia: string;
  nombre_municipio: string;
  nombre_estado: string;
  id_recurso_3d: string;
  escala: string;
  radio_activacion: string;
  latitud: string;
  longitud: string;
  altitud: string;
  azimut: string;
  inclinacion: string;
  rotacion: string;
};

type FilaHito = {
  nombre_hito: string;
  nombre_parroquia: string;
  nombre_municipio: string;
  nombre_estado: string;
};

const SELECCION_EVENTOS = `
  SELECT e.nombre_evento,
         e.nombre_hito,
         e.nombre_parroquia,
         e.nombre_municipio,
         e.nombre_estado,
         to_char(e.fecha_inicio, 'YYYY-MM-DD') AS fecha_inicio,
         to_char(e.fecha_fin, 'YYYY-MM-DD')    AS fecha_fin,
         e.descripcion
    FROM evento e
`;

const CONSULTA_EVENTOS = `${SELECCION_EVENTOS}
   ORDER BY e.fecha_inicio DESC, e.nombre_evento
`;

const CONSULTA_EVENTO = `${SELECCION_EVENTOS}
   WHERE e.nombre_evento = $1
     AND e.nombre_hito = $2
     AND e.nombre_parroquia = $3
     AND e.nombre_municipio = $4
     AND e.nombre_estado = $5
`;

const SELECCION_PUNTOS = `
  SELECT p.codigo,
         p.nombre_hito,
         p.nombre_parroquia,
         p.nombre_municipio,
         p.nombre_estado,
         p.id_recurso_3d,
         p.escala::text           AS escala,
         p.radio_activacion::text AS radio_activacion,
         p.latitud::text          AS latitud,
         p.longitud::text         AS longitud,
         p.altitud::text          AS altitud,
         p.azimut::text           AS azimut,
         p.inclinacion::text      AS inclinacion,
         p.rotacion::text         AS rotacion
    FROM punto_anclaje p
`;

const CONSULTA_PUNTOS = `${SELECCION_PUNTOS}
   ORDER BY p.nombre_hito, p.codigo
`;

const CONSULTA_PUNTO = `${SELECCION_PUNTOS}
   WHERE p.nombre_hito = $2
     AND p.nombre_parroquia = $3
     AND p.nombre_municipio = $4
     AND p.nombre_estado = $5
     AND p.codigo = $1
`;

const CONSULTA_HITOS = `
  SELECT nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado
    FROM hito
   ORDER BY nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado
`;

function codificar(...partes: string[]): string {
  return partes.map((parte) => encodeURIComponent(parte)).join(SEPARADOR);
}

function etiquetaHito(nombre: string, parroquia: string, municipio: string): string {
  return `${nombre} — ${parroquia}, ${municipio}`;
}

function hitoDeFila(fila: {
  nombre_hito: string;
  nombre_parroquia: string;
  nombre_municipio: string;
  nombre_estado: string;
}): HitoClave {
  return {
    nombre: fila.nombre_hito,
    parroquia: fila.nombre_parroquia,
    municipio: fila.nombre_municipio,
    estado: fila.nombre_estado,
  };
}

function mapEvento(fila: FilaEvento): EventoDto {
  const hito = hitoDeFila(fila);
  return {
    id: codificar(fila.nombre_evento, hito.nombre, hito.parroquia, hito.municipio, hito.estado),
    nombreEvento: fila.nombre_evento,
    hitoId: encodeHitoClave(hito),
    hitoEtiqueta: etiquetaHito(hito.nombre, hito.parroquia, hito.municipio),
    fechaInicio: fila.fecha_inicio,
    fechaFin: fila.fecha_fin,
    descripcion: fila.descripcion,
  };
}

function mapPunto(fila: FilaPunto): PuntoDto {
  const hito = hitoDeFila(fila);
  return {
    id: codificar(fila.codigo, hito.nombre, hito.parroquia, hito.municipio, hito.estado),
    codigo: fila.codigo,
    hitoId: encodeHitoClave(hito),
    hitoEtiqueta: etiquetaHito(hito.nombre, hito.parroquia, hito.municipio),
    idRecurso3d: fila.id_recurso_3d,
    escala: fila.escala,
    radioActivacion: fila.radio_activacion,
    latitud: fila.latitud,
    longitud: fila.longitud,
    altitud: fila.altitud,
    azimut: fila.azimut,
    inclinacion: fila.inclinacion,
    rotacion: fila.rotacion,
  };
}

export function parseRecurso(raw: string): Recurso {
  if (!RECURSOS.includes(raw as Recurso)) {
    throw new ValidationError(
      "recurso",
      `El recurso debe ser uno de: ${RECURSOS.join(", ")}.`,
    );
  }
  return raw as Recurso;
}

export async function listarPatrimonio(
  executor: Queryable = db,
): Promise<PatrimonioDto> {
  const [eventos, puntos, hitos] = await Promise.all([
    executor.query<FilaEvento>(CONSULTA_EVENTOS),
    executor.query<FilaPunto>(CONSULTA_PUNTOS),
    executor.query<FilaHito>(CONSULTA_HITOS),
  ]);

  return {
    eventos: eventos.rows.map(mapEvento),
    puntos: puntos.rows.map(mapPunto),
    hitos: hitos.rows.map((fila) => ({
      id: encodeHitoClave(hitoDeFila(fila)),
      etiqueta: etiquetaHito(
        fila.nombre_hito,
        fila.nombre_parroquia,
        fila.nombre_municipio,
      ),
    })),
  };
}

function leerObjeto(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new ValidationError("body", "El cuerpo debe ser un objeto JSON.");
  }
  return input as Record<string, unknown>;
}

/** Las partes de la clave compuesta se separan con "~", así que no lo admiten. */
function parte(valor: unknown, campo: string, maximo: number): string {
  const texto = requiredString(valor, campo, maximo);
  if (texto.includes(SEPARADOR)) {
    throw new ValidationError(campo, `El campo "${campo}" no puede contener el carácter "~".`);
  }
  return texto;
}

function hitoDe(valor: unknown): HitoClave {
  const raw = requiredString(valor, "hitoId", 400);
  try {
    return decodeHitoClave(raw);
  } catch (error) {
    if (error instanceof ValidationError) {
      throw new ValidationError("hitoId", error.message);
    }
    throw error;
  }
}

function fecha(valor: unknown, campo: string): string {
  const texto = requiredString(valor, campo, 10);
  if (!FORMATO_FECHA.test(texto)) {
    throw new ValidationError(
      campo,
      `El campo "${campo}" debe tener el formato AAAA-MM-DD.`,
    );
  }
  return texto;
}

function decodificar(raw: string, partes: number, etiqueta: string): string[] {
  const trozos = raw.split(SEPARADOR);
  if (trozos.length !== partes) {
    throw new ValidationError(
      "clave",
      `La clave de ${etiqueta} debe tener ${partes} partes.`,
    );
  }

  let valores: string[];
  try {
    valores = trozos.map((trozo) => decodeURIComponent(trozo));
  } catch {
    throw new ValidationError("clave", `La clave de ${etiqueta} tiene un formato inválido.`);
  }

  if (valores.some((valor) => valor.trim() === "")) {
    throw new ValidationError(
      "clave",
      `Ninguna parte de la clave de ${etiqueta} puede estar vacía.`,
    );
  }

  return valores;
}

type ClaveEvento = { nombreEvento: string; hito: HitoClave };
type ClavePunto = { codigo: string; hito: HitoClave };

function parseClaveEvento(raw: string): ClaveEvento {
  const [nombreEvento, nombre, parroquia, municipio, estado] = decodificar(
    raw,
    5,
    "evento",
  );
  return { nombreEvento, hito: { nombre, parroquia, municipio, estado } };
}

function parseClavePunto(raw: string): ClavePunto {
  const [codigo, nombre, parroquia, municipio, estado] = decodificar(
    raw,
    5,
    "punto de anclaje",
  );
  return { codigo, hito: { nombre, parroquia, municipio, estado } };
}

export type DatosEvento = {
  nombreEvento: string;
  hito: HitoClave;
  fechaInicio: string;
  fechaFin: string;
  descripcion: string | undefined;
};

function parsearEvento(input: unknown): DatosEvento {
  const body = leerObjeto(input);
  const fechaInicio = fecha(body.fechaInicio, "fechaInicio");
  const fechaFin = fecha(body.fechaFin, "fechaFin");

  if (fechaFin < fechaInicio) {
    throw new ValidationError(
      "fechaFin",
      "La fecha de fin no puede ser anterior a la de inicio (M07).",
    );
  }

  return {
    nombreEvento: parte(body.nombreEvento, "nombreEvento", MAXIMO_NOMBRE_EVENTO),
    hito: hitoDe(body.hitoId),
    fechaInicio,
    fechaFin,
    descripcion: optionalString(body.descripcion, "descripcion", MAXIMO_DESCRIPCION),
  };
}

export type DatosPunto = {
  codigo: string;
  hito: HitoClave;
  idRecurso3d: string;
  escala: number;
  radioActivacion: number;
  latitud: number;
  longitud: number;
  altitud: number;
  azimut: number;
  inclinacion: number;
  rotacion: number;
};

function parsearPunto(input: unknown): DatosPunto {
  const body = leerObjeto(input);

  const latitud = requiredNumber(body.latitud, "latitud");
  if (latitud < -90 || latitud > 90) {
    throw new ValidationError("latitud", "La latitud debe estar entre -90 y 90 (R01).");
  }

  const longitud = requiredNumber(body.longitud, "longitud");
  if (longitud < -180 || longitud > 180) {
    throw new ValidationError("longitud", "La longitud debe estar entre -180 y 180 (R01).");
  }

  return {
    codigo: parte(body.codigo, "codigo", MAXIMO_CODIGO),
    hito: hitoDe(body.hitoId),
    idRecurso3d: parte(body.idRecurso3d, "idRecurso3d", MAXIMO_RECURSO_3D),
    escala: requiredNumber(body.escala, "escala"),
    radioActivacion: requiredNumber(body.radioActivacion, "radioActivacion"),
    latitud,
    longitud,
    altitud: requiredNumber(body.altitud, "altitud"),
    azimut: requiredNumber(body.azimut, "azimut"),
    inclinacion: requiredNumber(body.inclinacion, "inclinacion"),
    rotacion: requiredNumber(body.rotacion, "rotacion"),
  };
}

function parametrosHito(hito: HitoClave): string[] {
  return [hito.nombre, hito.parroquia, hito.municipio, hito.estado];
}

async function buscarEvento(
  tx: Queryable,
  clave: ClaveEvento,
): Promise<EventoDto | null> {
  const filas = await tx.query<FilaEvento>(CONSULTA_EVENTO, [
    clave.nombreEvento,
    ...parametrosHito(clave.hito),
  ]);
  const fila = filas.rows[0];
  return fila ? mapEvento(fila) : null;
}

async function buscarPunto(
  tx: Queryable,
  clave: ClavePunto,
): Promise<PuntoDto | null> {
  const filas = await tx.query<FilaPunto>(CONSULTA_PUNTO, [
    clave.codigo,
    ...parametrosHito(clave.hito),
  ]);
  const fila = filas.rows[0];
  return fila ? mapPunto(fila) : null;
}

async function leerEvento(tx: Queryable, clave: ClaveEvento): Promise<EventoDto> {
  const evento = await buscarEvento(tx, clave);
  if (!evento) throw new Error("El evento se guardó pero no se pudo leer de vuelta.");
  return evento;
}

async function leerPunto(tx: Queryable, clave: ClavePunto): Promise<PuntoDto> {
  const punto = await buscarPunto(tx, clave);
  if (!punto) throw new Error("El punto de anclaje se guardó pero no se pudo leer de vuelta.");
  return punto;
}

/** Lectura puntual de un evento o un punto de anclaje; null si no existe. */
export async function obtenerPatrimonio(
  recurso: Recurso,
  clave: string,
  executor: Queryable = db,
): Promise<EventoDto | PuntoDto | null> {
  return recurso === "eventos"
    ? buscarEvento(executor, parseClaveEvento(clave))
    : buscarPunto(executor, parseClavePunto(clave));
}

async function crearEventoEnTx(tx: Queryable, input: unknown): Promise<EventoDto> {
  const datos = parsearEvento(input);
  await tx.query(
    `INSERT INTO evento
       (nombre_evento, nombre_hito, nombre_parroquia, nombre_municipio,
        nombre_estado, fecha_inicio, fecha_fin, descripcion)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      datos.nombreEvento,
      ...parametrosHito(datos.hito),
      datos.fechaInicio,
      datos.fechaFin,
      datos.descripcion ?? null,
    ],
  );
  return leerEvento(tx, { nombreEvento: datos.nombreEvento, hito: datos.hito });
}

async function crearPuntoEnTx(tx: Queryable, input: unknown): Promise<PuntoDto> {
  const datos = parsearPunto(input);
  await tx.query(
    `INSERT INTO punto_anclaje
       (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado, codigo,
        id_recurso_3d, escala, radio_activacion, latitud, longitud, altitud,
        azimut, inclinacion, rotacion)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
    [
      ...parametrosHito(datos.hito),
      datos.codigo,
      datos.idRecurso3d,
      datos.escala,
      datos.radioActivacion,
      datos.latitud,
      datos.longitud,
      datos.altitud,
      datos.azimut,
      datos.inclinacion,
      datos.rotacion,
    ],
  );
  return leerPunto(tx, { codigo: datos.codigo, hito: datos.hito });
}

export async function crearPatrimonio(
  recurso: Recurso,
  input: unknown,
  executor?: Queryable,
): Promise<EventoDto | PuntoDto> {
  if (executor) {
    return recurso === "eventos"
      ? crearEventoEnTx(executor, input)
      : crearPuntoEnTx(executor, input);
  }
  return withTransaction(
    (tx): Promise<EventoDto | PuntoDto> =>
      recurso === "eventos" ? crearEventoEnTx(tx, input) : crearPuntoEnTx(tx, input),
  );
}

async function actualizarEventoEnTx(
  tx: Queryable,
  claveRaw: string,
  input: unknown,
): Promise<EventoDto | null> {
  const clave = parseClaveEvento(claveRaw);
  const datos = parsearEvento(input);
  const resultado = await tx.query(
    `UPDATE evento
        SET nombre_evento    = $1,
            nombre_hito      = $2,
            nombre_parroquia = $3,
            nombre_municipio = $4,
            nombre_estado    = $5,
            fecha_inicio     = $6,
            fecha_fin        = $7,
            descripcion      = $8
      WHERE nombre_evento    = $9
        AND nombre_hito      = $10
        AND nombre_parroquia = $11
        AND nombre_municipio = $12
        AND nombre_estado    = $13
      RETURNING nombre_evento`,
    [
      datos.nombreEvento,
      ...parametrosHito(datos.hito),
      datos.fechaInicio,
      datos.fechaFin,
      datos.descripcion ?? null,
      clave.nombreEvento,
      ...parametrosHito(clave.hito),
    ],
  );
  if (resultado.rows.length === 0) return null;
  return leerEvento(tx, { nombreEvento: datos.nombreEvento, hito: datos.hito });
}

async function actualizarPuntoEnTx(
  tx: Queryable,
  claveRaw: string,
  input: unknown,
): Promise<PuntoDto | null> {
  const clave = parseClavePunto(claveRaw);
  const datos = parsearPunto(input);
  const resultado = await tx.query(
    `UPDATE punto_anclaje
        SET nombre_hito      = $1,
            nombre_parroquia = $2,
            nombre_municipio = $3,
            nombre_estado    = $4,
            codigo           = $5,
            id_recurso_3d    = $6,
            escala           = $7,
            radio_activacion = $8,
            latitud          = $9,
            longitud         = $10,
            altitud          = $11,
            azimut           = $12,
            inclinacion      = $13,
            rotacion         = $14
      WHERE nombre_hito      = $15
        AND nombre_parroquia = $16
        AND nombre_municipio = $17
        AND nombre_estado    = $18
        AND codigo           = $19
      RETURNING codigo`,
    [
      ...parametrosHito(datos.hito),
      datos.codigo,
      datos.idRecurso3d,
      datos.escala,
      datos.radioActivacion,
      datos.latitud,
      datos.longitud,
      datos.altitud,
      datos.azimut,
      datos.inclinacion,
      datos.rotacion,
      ...parametrosHito(clave.hito),
      clave.codigo,
    ],
  );
  if (resultado.rows.length === 0) return null;
  return leerPunto(tx, { codigo: datos.codigo, hito: datos.hito });
}

export async function actualizarPatrimonio(
  recurso: Recurso,
  clave: string,
  input: unknown,
  executor?: Queryable,
): Promise<EventoDto | PuntoDto | null> {
  if (executor) {
    return recurso === "eventos"
      ? actualizarEventoEnTx(executor, clave, input)
      : actualizarPuntoEnTx(executor, clave, input);
  }
  return withTransaction(
    (tx): Promise<EventoDto | PuntoDto | null> =>
      recurso === "eventos"
        ? actualizarEventoEnTx(tx, clave, input)
        : actualizarPuntoEnTx(tx, clave, input),
  );
}

function esViolacionDeDependencia(error: unknown): boolean {
  // 23503 para NO ACTION y 23001 para ON DELETE RESTRICT.
  const codigo = (error as { code?: string } | null)?.code;
  return codigo === "23503" || codigo === "23001";
}

async function eliminarEnTx(
  tx: Queryable,
  recurso: Recurso,
  claveRaw: string,
): Promise<boolean> {
  try {
    if (recurso === "eventos") {
      const clave = parseClaveEvento(claveRaw);
      const resultado = await tx.query(
        `DELETE FROM evento
          WHERE nombre_evento    = $1
            AND nombre_hito      = $2
            AND nombre_parroquia = $3
            AND nombre_municipio = $4
            AND nombre_estado    = $5
          RETURNING nombre_evento`,
        [clave.nombreEvento, ...parametrosHito(clave.hito)],
      );
      return resultado.rows.length > 0;
    }

    const clave = parseClavePunto(claveRaw);
    const resultado = await tx.query(
      `DELETE FROM punto_anclaje
        WHERE nombre_hito      = $1
          AND nombre_parroquia = $2
          AND nombre_municipio = $3
          AND nombre_estado    = $4
          AND codigo           = $5
        RETURNING codigo`,
      [...parametrosHito(clave.hito), clave.codigo],
    );
    return resultado.rows.length > 0;
  } catch (error) {
    if (esViolacionDeDependencia(error)) {
      throw new ValidationError(
        "clave",
        "No se puede eliminar el registro porque tiene dependientes asociados.",
      );
    }
    throw error;
  }
}

export async function eliminarPatrimonio(
  recurso: Recurso,
  clave: string,
  executor?: Queryable,
): Promise<boolean> {
  if (executor) return eliminarEnTx(executor, recurso, clave);
  return withTransaction((tx) => eliminarEnTx(tx, recurso, clave));
}
