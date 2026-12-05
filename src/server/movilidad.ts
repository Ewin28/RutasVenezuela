import { db, withTransaction } from "@/lib/db";
import {
  EQUIPAMIENTOS_PARADA,
  ESTADOS_PARADA,
  ESTADOS_VIA,
  MODALIDADES_PARADA,
  MODOS_VIA,
  TIPOS_VIA,
} from "@/lib/movilidad-constantes";
import {
  decodeHitoClave,
  encodeHitoClave,
  type HitoClave,
} from "@/server/hito-key";
import type { Queryable } from "@/server/queryable";
import {
  ValidationError,
  optionalNumber,
  optionalStringArray,
  requiredEnum,
  requiredNumber,
  requiredString,
} from "@/server/validation";

export const RECURSOS = ["vias", "paradas"] as const;
export type Recurso = (typeof RECURSOS)[number];

const MAXIMO_NOMBRE = 80;
const MAXIMO_CODIGO_VIA = 20;
const MAXIMO_CODIGO_PARADA = 30;
const FORMATO_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export type ViaDto = {
  id: string;
  codigo: string;
  nombre: string;
  tipo: string;
  condicionTerreno: string;
  desnivel: string | null;
  estado: string;
  modos: string[];
  paradas: number;
};

export type HitoOpcion = { id: string; etiqueta: string };

export type ParadaHitoDto = HitoClave & { id: string };

export type ParadaDto = {
  id: string;
  codigoOficial: string;
  nombre: string;
  modalidad: string;
  tarifa: string;
  nivelAccesibilidad: number;
  estadoOperativo: string;
  frecuenciaMin: number;
  aforoMax: number;
  apertura: string;
  cierre: string;
  latitud: string;
  longitud: string;
  elevacion: string | null;
  equipamiento: string[];
  codigoVia: string;
  via: string;
  hitos: ParadaHitoDto[];
};

export type MovilidadDto = {
  vias: ViaDto[];
  paradas: ParadaDto[];
  hitos: HitoOpcion[];
};

type FilaVia = {
  codigo: string;
  nombre: string;
  tipo: string;
  condicion_terreno: string;
  desnivel: string | null;
  estado: string;
  modos: string[];
  paradas: number;
};

type FilaParada = {
  codigo_oficial: string;
  nombre: string;
  modalidad: string;
  tarifa: string;
  nivel_accesibilidad: number;
  estado_operativo: string;
  frecuencia_min: number;
  aforo_max: number;
  apertura: string;
  cierre: string;
  latitud: string;
  longitud: string;
  elevacion: string | null;
  equipamiento: string[];
  codigo_via: string;
  via: string;
  hitos: ParadaHitoDto[];
};

type FilaHito = {
  nombre_hito: string;
  nombre_parroquia: string;
  nombre_municipio: string;
  nombre_estado: string;
};

const CONSULTA_VIAS = `
  SELECT v.codigo,
         v.nombre,
         v.tipo,
         v.condicion_terreno,
         v.desnivel,
         v.estado,
         COALESCE((
           SELECT json_agg(m.modo ORDER BY m.modo)
             FROM via_modo_permitido m
            WHERE m.codigo_via = v.codigo
         ), '[]'::json) AS modos,
         (SELECT count(*)::int FROM parada p WHERE p.codigo_via = v.codigo) AS paradas
    FROM via v
   ORDER BY v.codigo
`;

const CONSULTA_PARADAS = `
  SELECT p.codigo_oficial,
         p.nombre,
         p.modalidad,
         p.tarifa,
         p.nivel_accesibilidad,
         p.estado_operativo,
         p.frecuencia_min,
         p.aforo_max,
         to_char(p.apertura, 'HH24:MI') AS apertura,
         to_char(p.cierre, 'HH24:MI')   AS cierre,
         p.latitud,
         p.longitud,
         p.elevacion,
         COALESCE((
           SELECT json_agg(pe.equipamiento ORDER BY pe.equipamiento)
             FROM parada_equipamiento pe
            WHERE pe.codigo_oficial = p.codigo_oficial
         ), '[]'::json) AS equipamiento,
         p.codigo_via,
         v.nombre AS via,
         COALESCE((
           SELECT json_agg(json_build_object(
                    'nombre',    pch.nombre_hito,
                    'parroquia', pch.nombre_parroquia,
                    'municipio', pch.nombre_municipio,
                    'estado',    pch.nombre_estado
                  ) ORDER BY pch.nombre_hito)
             FROM parada_cercana_hito pch
            WHERE pch.codigo_oficial = p.codigo_oficial
         ), '[]'::json) AS hitos
    FROM parada p
    CROSS JOIN LATERAL (
      SELECT ARRAY(SELECT pe.equipamiento FROM parada_equipamiento pe
        WHERE pe.codigo_oficial = p.codigo_oficial) AS equipos
    ) e
    JOIN via v ON v.codigo = p.codigo_via
   ORDER BY p.codigo_oficial
`;

const CONSULTA_HITOS = `
  SELECT nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado
    FROM hito
   ORDER BY nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado
`;

function mapVia(fila: FilaVia): ViaDto {
  return {
    id: fila.codigo,
    codigo: fila.codigo,
    nombre: fila.nombre,
    tipo: fila.tipo,
    condicionTerreno: fila.condicion_terreno,
    desnivel: fila.desnivel,
    estado: fila.estado,
    modos: fila.modos,
    paradas: fila.paradas,
  };
}

function mapParada(fila: FilaParada): ParadaDto {
  return {
    id: fila.codigo_oficial,
    codigoOficial: fila.codigo_oficial,
    nombre: fila.nombre,
    modalidad: fila.modalidad,
    tarifa: fila.tarifa,
    nivelAccesibilidad: fila.nivel_accesibilidad,
    estadoOperativo: fila.estado_operativo,
    frecuenciaMin: fila.frecuencia_min,
    aforoMax: fila.aforo_max,
    apertura: fila.apertura,
    cierre: fila.cierre,
    latitud: fila.latitud,
    longitud: fila.longitud,
    elevacion: fila.elevacion,
    equipamiento: fila.equipamiento,
    codigoVia: fila.codigo_via,
    via: fila.via,
    hitos: fila.hitos.map((hito) => ({ ...hito, id: encodeHitoClave(hito) })),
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

export type FiltrosMovilidad = {
  estadoVia?: string;
  tipoVia?: string;
  modalidadParada?: string;
  viaParada?: string;
  estadoParada?: string;
};

export async function listarMovilidad(
  filtros: FiltrosMovilidad = {},
  executor: Queryable = db,
): Promise<MovilidadDto> {
  const condicionesVias: string[] = [];
  const valoresVias: unknown[] = [];
  if (filtros.estadoVia) {
    valoresVias.push(filtros.estadoVia);
    condicionesVias.push(`v.estado = $${valoresVias.length}`);
  }
  if (filtros.tipoVia) {
    valoresVias.push(filtros.tipoVia);
    condicionesVias.push(`v.tipo = $${valoresVias.length}`);
  }
  const sqlVias = condicionesVias.length
    ? CONSULTA_VIAS.replace(
        "ORDER BY v.codigo",
        `WHERE ${condicionesVias.join(" AND ")} ORDER BY v.codigo`,
      )
    : CONSULTA_VIAS;

  const condicionesParadas: string[] = [];
  const valoresParadas: unknown[] = [];
  if (filtros.modalidadParada) {
    valoresParadas.push(filtros.modalidadParada);
    condicionesParadas.push(`p.modalidad = $${valoresParadas.length}`);
  }
  if (filtros.viaParada) {
    valoresParadas.push(filtros.viaParada);
    condicionesParadas.push(`p.codigo_via = $${valoresParadas.length}`);
  }
  if (filtros.estadoParada) {
    valoresParadas.push(filtros.estadoParada);
    condicionesParadas.push(`p.estado_operativo = $${valoresParadas.length}`);
  }
  const sqlParadas = condicionesParadas.length
    ? CONSULTA_PARADAS.replace(
        "ORDER BY p.codigo_oficial",
        `WHERE ${condicionesParadas.join(" AND ")} ORDER BY p.codigo_oficial`,
      )
    : CONSULTA_PARADAS;

  const [vias, paradas, hitos] = await Promise.all([
    executor.query<FilaVia>(sqlVias, valoresVias),
    executor.query<FilaParada>(sqlParadas, valoresParadas),
    executor.query<FilaHito>(CONSULTA_HITOS),
  ]);

  return {
    vias: vias.rows.map(mapVia),
    paradas: paradas.rows.map(mapParada),
    hitos: hitos.rows.map((fila) => ({
      id: encodeHitoClave({
        nombre: fila.nombre_hito,
        parroquia: fila.nombre_parroquia,
        municipio: fila.nombre_municipio,
        estado: fila.nombre_estado,
      }),
      etiqueta: `${fila.nombre_hito} — ${fila.nombre_parroquia}, ${fila.nombre_municipio}`,
    })),
  };
}

function leerObjeto(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new ValidationError("body", "El cuerpo debe ser un objeto JSON.");
  }
  return input as Record<string, unknown>;
}

function parte(valor: unknown, campo: string, maximo: number): string {
  const texto = requiredString(valor, campo, maximo);
  if (texto.includes("~")) {
    throw new ValidationError(campo, `El campo "${campo}" no puede contener el carácter "~".`);
  }
  return texto;
}

function hora(valor: unknown, campo: string): string {
  const texto = requiredString(valor, campo, 5);
  if (!FORMATO_HORA.test(texto)) {
    throw new ValidationError(campo, `El campo "${campo}" debe tener el formato HH:MM.`);
  }
  return texto;
}

export type DatosVia = {
  codigo: string;
  nombre: string;
  tipo: string;
  condicionTerreno: string;
  desnivel: number | undefined;
  estado: string;
  modos: string[] | undefined;
};

function parsearVia(input: unknown): DatosVia {
  const body = leerObjeto(input);
  return {
    codigo: parte(body.codigo, "codigo", MAXIMO_CODIGO_VIA),
    nombre: parte(body.nombre, "nombre", MAXIMO_NOMBRE),
    tipo: requiredEnum(body.tipo, "tipo", TIPOS_VIA),
    condicionTerreno: requiredString(body.condicionTerreno, "condicionTerreno", 40),
    desnivel: optionalNumber(body.desnivel, "desnivel"),
    estado: requiredEnum(body.estado, "estado", ESTADOS_VIA),
    modos: optionalStringArray(body.modos, "modos", 30)?.map((modo) =>
      requiredEnum(modo, "modos", MODOS_VIA),
    ),
  };
}

export type DatosParada = {
  codigoOficial: string;
  nombre: string;
  modalidad: string;
  tarifa: number;
  nivelAccesibilidad: number;
  estadoOperativo: string;
  frecuenciaMin: number;
  aforoMax: number;
  apertura: string;
  cierre: string;
  latitud: number;
  longitud: number;
  elevacion: number | undefined;
  equipamiento: string[];
  codigoVia: string;
  hitos: HitoClave[] | undefined;
};

function parsearParada(input: unknown): DatosParada {
  const body = leerObjeto(input);

  const tarifa = requiredNumber(body.tarifa, "tarifa");
  if (tarifa < 0) {
    throw new ValidationError("tarifa", "La tarifa no puede ser negativa (R18).");
  }

  const nivelAccesibilidad = requiredNumber(body.nivelAccesibilidad, "nivelAccesibilidad");
  if (!Number.isInteger(nivelAccesibilidad) || nivelAccesibilidad < 1) {
    throw new ValidationError(
      "nivelAccesibilidad",
      "El nivel de accesibilidad debe ser un entero mayor o igual a 1.",
    );
  }

  const frecuenciaMin = requiredNumber(body.frecuenciaMin, "frecuenciaMin");
  if (!Number.isInteger(frecuenciaMin) || frecuenciaMin <= 0) {
    throw new ValidationError(
      "frecuenciaMin",
      "La frecuencia debe ser un entero mayor que cero (R18).",
    );
  }

  const aforoMax = requiredNumber(body.aforoMax, "aforoMax");
  if (!Number.isInteger(aforoMax) || aforoMax <= 0) {
    throw new ValidationError(
      "aforoMax",
      "El aforo máximo debe ser un entero mayor que cero (R18).",
    );
  }

  const apertura = hora(body.apertura, "apertura");
  const cierre = hora(body.cierre, "cierre");
  if (apertura >= cierre) {
    throw new ValidationError(
      "cierre",
      "La hora de cierre debe ser mayor que la de apertura (R18).",
    );
  }

  const latitud = requiredNumber(body.latitud, "latitud");
  if (latitud < -90 || latitud > 90) {
    throw new ValidationError("latitud", "La latitud debe estar entre -90 y 90 (R01).");
  }

  const longitud = requiredNumber(body.longitud, "longitud");
  if (longitud < -180 || longitud > 180) {
    throw new ValidationError("longitud", "La longitud debe estar entre -180 y 180 (R01).");
  }

  const hitosBrutos = body.hitos;
  let hitos: HitoClave[] | undefined;
  if (hitosBrutos !== undefined && hitosBrutos !== null) {
    if (!Array.isArray(hitosBrutos)) {
      throw new ValidationError("hitos", 'El campo "hitos" debe ser una lista.');
    }
    hitos = hitosBrutos.map((item, indice) =>
      decodeHitoClave(
        requiredString(item, `hitos[${indice}]`, 400),
      ),
    );
  }

  return {
    codigoOficial: parte(body.codigoOficial, "codigoOficial", MAXIMO_CODIGO_PARADA),
    nombre: parte(body.nombre, "nombre", MAXIMO_NOMBRE),
    modalidad: requiredEnum(body.modalidad, "modalidad", MODALIDADES_PARADA),
    tarifa,
    nivelAccesibilidad,
    estadoOperativo: requiredEnum(body.estadoOperativo, "estadoOperativo", ESTADOS_PARADA),
    frecuenciaMin,
    aforoMax,
    apertura,
    cierre,
    latitud,
    longitud,
    elevacion: optionalNumber(body.elevacion, "elevacion"),
    equipamiento: (optionalStringArray(body.equipamiento, "equipamiento", 30) ?? []).map(
      (item) => requiredEnum(item, "equipamiento", EQUIPAMIENTOS_PARADA),
    ),
    codigoVia: parte(body.codigoVia, "codigoVia", MAXIMO_CODIGO_VIA),
    hitos,
  };
}

async function reemplazarModos(
  tx: Queryable,
  codigo: string,
  modos: string[],
): Promise<void> {
  await tx.query("DELETE FROM via_modo_permitido WHERE codigo_via = $1", [codigo]);
  for (const modo of modos) {
    await tx.query(
      "INSERT INTO via_modo_permitido (codigo_via, modo) VALUES ($1, $2)",
      [codigo, modo],
    );
  }
}

async function reemplazarEquipamiento(
  tx: Queryable,
  codigo: string,
  equipamiento: string[],
): Promise<void> {
  await tx.query("DELETE FROM parada_equipamiento WHERE codigo_oficial = $1", [codigo]);
  for (const item of equipamiento) {
    await tx.query(
      "INSERT INTO parada_equipamiento (codigo_oficial, equipamiento) VALUES ($1, $2)",
      [codigo, item],
    );
  }
}

async function reemplazarHitos(
  tx: Queryable,
  codigo: string,
  hitos: HitoClave[],
): Promise<void> {
  await tx.query("DELETE FROM parada_cercana_hito WHERE codigo_oficial = $1", [codigo]);
  for (const hito of hitos) {
    await tx.query(
      `INSERT INTO parada_cercana_hito
         (codigo_oficial, nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
       VALUES ($1, $2, $3, $4, $5)`,
      [codigo, hito.nombre, hito.parroquia, hito.municipio, hito.estado],
    );
  }
}

async function buscarVia(tx: Queryable, codigo: string): Promise<ViaDto | null> {
  const filas = await tx.query<FilaVia>(
    CONSULTA_VIAS.replace("ORDER BY v.codigo", "WHERE v.codigo = $1"),
    [codigo],
  );
  const fila = filas.rows[0];
  return fila ? mapVia(fila) : null;
}

async function buscarParada(tx: Queryable, codigo: string): Promise<ParadaDto | null> {
  const filas = await tx.query<FilaParada>(
    CONSULTA_PARADAS.replace("ORDER BY p.codigo_oficial", "WHERE p.codigo_oficial = $1"),
    [codigo],
  );
  const fila = filas.rows[0];
  return fila ? mapParada(fila) : null;
}

/** Lectura puntual de una vía o una parada; null si no existe. */
export async function obtenerMovilidad(
  recurso: Recurso,
  codigo: string,
  executor: Queryable = db,
): Promise<ViaDto | ParadaDto | null> {
  return recurso === "vias"
    ? buscarVia(executor, codigo)
    : buscarParada(executor, codigo);
}

async function leerVia(tx: Queryable, codigo: string): Promise<ViaDto> {
  const via = await buscarVia(tx, codigo);
  if (!via) throw new Error("La vía se guardó pero no se pudo leer de vuelta.");
  return via;
}

async function leerParada(tx: Queryable, codigo: string): Promise<ParadaDto> {
  const parada = await buscarParada(tx, codigo);
  if (!parada) throw new Error("La parada se guardó pero no se pudo leer de vuelta.");
  return parada;
}

async function crearViaEnTx(tx: Queryable, input: unknown): Promise<ViaDto> {
  const datos = parsearVia(input);
  await tx.query(
    `INSERT INTO via (codigo, nombre, tipo, condicion_terreno, desnivel, estado)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      datos.codigo,
      datos.nombre,
      datos.tipo,
      datos.condicionTerreno,
      datos.desnivel ?? null,
      datos.estado,
    ],
  );
  await reemplazarModos(tx, datos.codigo, datos.modos ?? []);
  return leerVia(tx, datos.codigo);
}

async function crearParadaEnTx(tx: Queryable, input: unknown): Promise<ParadaDto> {
  const datos = parsearParada(input);
  await tx.query(
    `INSERT INTO parada
       (codigo_oficial, nombre, modalidad, tarifa, nivel_accesibilidad,
        estado_operativo, frecuencia_min, aforo_max, apertura, cierre,
        latitud, longitud, elevacion, codigo_via)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
             $11, $12, $13, $14)`,
    [
      datos.codigoOficial,
      datos.nombre,
      datos.modalidad,
      datos.tarifa,
      datos.nivelAccesibilidad,
      datos.estadoOperativo,
      datos.frecuenciaMin,
      datos.aforoMax,
      datos.apertura,
      datos.cierre,
      datos.latitud,
      datos.longitud,
      datos.elevacion ?? null,
      datos.codigoVia,
    ],
  );
  await reemplazarEquipamiento(tx, datos.codigoOficial, datos.equipamiento);
  await reemplazarHitos(tx, datos.codigoOficial, datos.hitos ?? []);
  return leerParada(tx, datos.codigoOficial);
}

export async function crearMovilidad(
  recurso: Recurso,
  input: unknown,
  executor?: Queryable,
): Promise<ViaDto | ParadaDto> {
  if (executor) {
    return recurso === "vias"
      ? crearViaEnTx(executor, input)
      : crearParadaEnTx(executor, input);
  }
  return withTransaction(
    (tx): Promise<ViaDto | ParadaDto> =>
      recurso === "vias" ? crearViaEnTx(tx, input) : crearParadaEnTx(tx, input),
  );
}

async function actualizarViaEnTx(
  tx: Queryable,
  codigoAnterior: string,
  input: unknown,
): Promise<ViaDto | null> {
  const datos = parsearVia(input);
  const resultado = await tx.query(
    `UPDATE via
        SET codigo = $1,
            nombre = $2,
            tipo = $3,
            condicion_terreno = $4,
            desnivel = $5,
            estado = $6
      WHERE codigo = $7
      RETURNING codigo`,
    [
      datos.codigo,
      datos.nombre,
      datos.tipo,
      datos.condicionTerreno,
      datos.desnivel ?? null,
      datos.estado,
      codigoAnterior,
    ],
  );
  if (resultado.rows.length === 0) return null;

  if (datos.modos !== undefined) {
    await reemplazarModos(tx, datos.codigo, datos.modos);
  }
  return leerVia(tx, datos.codigo);
}

async function actualizarParadaEnTx(
  tx: Queryable,
  codigoAnterior: string,
  input: unknown,
): Promise<ParadaDto | null> {
  const datos = parsearParada(input);
  const resultado = await tx.query(
    `UPDATE parada
        SET codigo_oficial = $1,
            nombre = $2,
            modalidad = $3,
            tarifa = $4,
            nivel_accesibilidad = $5,
            estado_operativo = $6,
            frecuencia_min = $7,
            aforo_max = $8,
            apertura = $9,
            cierre = $10,
            latitud = $11,
            longitud = $12,
            elevacion = $13,
            codigo_via = $14
      WHERE codigo_oficial = $15
      RETURNING codigo_oficial`,
    [
      datos.codigoOficial,
      datos.nombre,
      datos.modalidad,
      datos.tarifa,
      datos.nivelAccesibilidad,
      datos.estadoOperativo,
      datos.frecuenciaMin,
      datos.aforoMax,
      datos.apertura,
      datos.cierre,
      datos.latitud,
      datos.longitud,
      datos.elevacion ?? null,
      datos.codigoVia,
      codigoAnterior,
    ],
  );
  if (resultado.rows.length === 0) return null;

  await reemplazarEquipamiento(tx, datos.codigoOficial, datos.equipamiento);
  if (datos.hitos !== undefined) {
    await reemplazarHitos(tx, datos.codigoOficial, datos.hitos);
  }
  return leerParada(tx, datos.codigoOficial);
}

export async function actualizarMovilidad(
  recurso: Recurso,
  codigo: string,
  input: unknown,
  executor?: Queryable,
): Promise<ViaDto | ParadaDto | null> {
  if (executor) {
    return recurso === "vias"
      ? actualizarViaEnTx(executor, codigo, input)
      : actualizarParadaEnTx(executor, codigo, input);
  }
  return withTransaction(
    (tx): Promise<ViaDto | ParadaDto | null> =>
      recurso === "vias"
        ? actualizarViaEnTx(tx, codigo, input)
        : actualizarParadaEnTx(tx, codigo, input),
  );
}

function esViolacionDeDependencia(error: unknown): boolean {
  // 23503 para NO ACTION y 23001 para ON DELETE RESTRICT.
  const codigo = (error as { code?: string } | null)?.code;
  return codigo === "23503" || codigo === "23001";
}

function mensajeDeDependencia(recurso: Recurso): string {
  return recurso === "vias"
    ? "No se puede eliminar la vía porque tiene paradas, incidencias o rutas asociadas."
    : "No se puede eliminar la parada porque tiene incidencias o rutas asociadas.";
}

async function eliminarEnTx(
  tx: Queryable,
  recurso: Recurso,
  codigo: string,
): Promise<boolean> {
  try {
    if (recurso === "vias") {
      const resultado = await tx.query(
        "DELETE FROM via WHERE codigo = $1 RETURNING codigo",
        [codigo],
      );
      return resultado.rows.length > 0;
    }
    const resultado = await tx.query(
      "DELETE FROM parada WHERE codigo_oficial = $1 RETURNING codigo_oficial",
      [codigo],
    );
    return resultado.rows.length > 0;
  } catch (error) {
    if (esViolacionDeDependencia(error)) {
      throw new ValidationError("codigo", mensajeDeDependencia(recurso));
    }
    throw error;
  }
}

export async function eliminarMovilidad(
  recurso: Recurso,
  codigo: string,
  executor?: Queryable,
): Promise<boolean> {
  if (executor) return eliminarEnTx(executor, recurso, codigo);
  return withTransaction((tx) => eliminarEnTx(tx, recurso, codigo));
}
