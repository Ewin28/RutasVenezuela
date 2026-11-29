import { db, withTransaction } from "@/lib/db";
import { encodeHitoClave, type HitoClave } from "@/server/hito-key";
import type { Queryable } from "@/server/queryable";
import {
  ValidationError,
  optionalNumber,
  requiredBoolean,
  requiredEnum,
  requiredNumberInRange,
  requiredString,
} from "@/server/validation";

export const ESTADOS_OPERATIVOS = [
  "disponible",
  "en restauración",
  "clausurado temporalmente",
  "cerrado permanentemente",
] as const;

export type EstadoOperativo = (typeof ESTADOS_OPERATIVOS)[number];

export const DIAS_SEMANA = [
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
  "domingo",
] as const;

export type DiaSemana = (typeof DIAS_SEMANA)[number];

export type HitoHorarioDto = {
  dia: string;
  apertura: string;
  cierre: string;
};

export type HitoDto = {
  id: string;
  nombreHito: string;
  nombreParroquia: string;
  nombreMunicipio: string;
  nombreEstado: string;
  estadoOperativo: EstadoOperativo;
  libreAcceso: boolean;
  latitud: string;
  longitud: string;
  elevacion: string | null;
  categorias: string[];
  horarios: HitoHorarioDto[];
  calificacionPromedio: number | null;
};

export type HitoFiltros = {
  q?: string;
  parroquia?: string;
  estadoOperativo?: string;
  categoria?: string;
};

type HitoRow = {
  nombre_hito: string;
  nombre_parroquia: string;
  nombre_municipio: string;
  nombre_estado: string;
  estado_operativo: EstadoOperativo;
  libre_acceso: boolean;
  latitud: string;
  longitud: string;
  elevacion: string | null;
  categorias: string[];
  horarios: HitoHorarioDto[];
  calificacion_promedio: number | null;
};

type DatosHito = {
  nombre: string;
  parroquia: string;
  municipio: string;
  estadoGeografico: string;
  estadoOperativo: EstadoOperativo;
  libreAcceso: boolean;
  latitud: number;
  longitud: number;
  elevacion: number | null;
  categorias: string[];
  horarios: { dia: DiaSemana; apertura: string; cierre: string }[];
};

const COLUMNAS = `
  h.nombre_hito,
  h.nombre_parroquia,
  h.nombre_municipio,
  h.nombre_estado,
  h.estado_operativo,
  h.libre_acceso,
  trim_scale(h.latitud)::text   AS latitud,
  trim_scale(h.longitud)::text  AS longitud,
  trim_scale(h.elevacion)::text AS elevacion,
  (
    SELECT avg(e.calificacion)::float8 FROM evaluacion e
    WHERE (e.nombre_hito,e.nombre_parroquia,e.nombre_municipio,e.nombre_estado)
        = (h.nombre_hito,h.nombre_parroquia,h.nombre_municipio,h.nombre_estado)
  ) AS calificacion_promedio,
  COALESCE((
    SELECT json_agg(hc.nombre_categoria ORDER BY hc.nombre_categoria)
      FROM hito_categoria hc
     WHERE (hc.nombre_hito, hc.nombre_parroquia, hc.nombre_municipio, hc.nombre_estado)
         = (h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado)
  ), '[]'::json) AS categorias,
  COALESCE((
    SELECT json_agg(json_build_object(
             'dia',      initcap(hh.dia),
             'apertura', to_char(hh.apertura, 'HH24:MI'),
             'cierre',   to_char(hh.cierre, 'HH24:MI')
           ) ORDER BY CASE hh.dia
                        WHEN 'lunes'     THEN 1
                        WHEN 'martes'    THEN 2
                        WHEN 'miércoles' THEN 3
                        WHEN 'jueves'    THEN 4
                        WHEN 'viernes'   THEN 5
                        WHEN 'sábado'    THEN 6
                        WHEN 'domingo'   THEN 7
                      END)
      FROM hito_horario hh
     WHERE (hh.nombre_hito, hh.nombre_parroquia, hh.nombre_municipio, hh.nombre_estado)
         = (h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado)
  ), '[]'::json) AS horarios
`;

function mapHito(row: HitoRow): HitoDto {
  return {
    id: encodeHitoClave({
      nombre: row.nombre_hito,
      parroquia: row.nombre_parroquia,
      municipio: row.nombre_municipio,
      estado: row.nombre_estado,
    }),
    nombreHito: row.nombre_hito,
    nombreParroquia: row.nombre_parroquia,
    nombreMunicipio: row.nombre_municipio,
    nombreEstado: row.nombre_estado,
    estadoOperativo: row.estado_operativo,
    libreAcceso: row.libre_acceso,
    latitud: row.latitud,
    longitud: row.longitud,
    elevacion: row.elevacion,
    categorias: row.categorias,
    horarios: row.horarios,
    calificacionPromedio: row.calificacion_promedio,
  };
}

function validarParteClave(valor: unknown, campo: string, maximo: number): string {
  const texto = requiredString(valor, campo, maximo);
  if (texto.includes("~")) {
    throw new ValidationError(campo, `El campo "${campo}" no puede contener el carácter "~".`);
  }
  return texto;
}

export function parseHitoInput(input: unknown): DatosHito {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new ValidationError("body", "El cuerpo debe ser un objeto JSON.");
  }
  const body = input as Record<string, unknown>;

  const nombre = validarParteClave(body.nombreHito, "nombreHito", 80);
  const parroquia = validarParteClave(body.nombreParroquia, "nombreParroquia", 60);
  const municipio = validarParteClave(body.nombreMunicipio, "nombreMunicipio", 60);
  const estadoGeografico = validarParteClave(body.nombreEstado, "nombreEstado", 60);

  const estadoOperativo = requiredEnum(
    body.estadoOperativo,
    "estadoOperativo",
    ESTADOS_OPERATIVOS,
  );

  const latitud = requiredNumberInRange(body.latitud, "latitud", -90, 90);
  const longitud = requiredNumberInRange(body.longitud, "longitud", -180, 180);
  const elevacion = optionalNumber(body.elevacion, "elevacion") ?? null;

  const categoriasBrutas = body.categorias ?? [];
  if (!Array.isArray(categoriasBrutas)) {
    throw new ValidationError("categorias", "El campo \"categorias\" debe ser una lista.");
  }
  const categorias = [
    ...new Set(
      categoriasBrutas.map((categoria, indice) =>
        requiredString(categoria, `categorias[${indice}]`, 40),
      ),
    ),
  ];

  const horariosBrutos = body.horarios ?? [];
  if (!Array.isArray(horariosBrutos)) {
    throw new ValidationError("horarios", "El campo \"horarios\" debe ser una lista.");
  }

  const horarios: DatosHito["horarios"] = [];
  const diasVistos = new Set<string>();

  horariosBrutos.forEach((item, indice) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new ValidationError(
        `horarios[${indice}]`,
        "Cada horario debe tener día, apertura y cierre.",
      );
    }
    const horario = item as Record<string, unknown>;
    const dia = requiredString(horario.dia, `horarios[${indice}].dia`).toLowerCase();
    if (!DIAS_SEMANA.includes(dia as DiaSemana)) {
      throw new ValidationError(
        `horarios[${indice}].dia`,
        `El día debe ser uno de: ${DIAS_SEMANA.join(", ")}.`,
      );
    }
    if (diasVistos.has(dia)) {
      throw new ValidationError(
        `horarios[${indice}].dia`,
        `El hito ya tiene un horario para el día ${dia} (M05).`,
      );
    }
    diasVistos.add(dia);

    const apertura = requiredString(horario.apertura, `horarios[${indice}].apertura`, 5);
    const cierre = requiredString(horario.cierre, `horarios[${indice}].cierre`, 5);
    const formatoHora = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (!formatoHora.test(apertura) || !formatoHora.test(cierre)) {
      throw new ValidationError(
        `horarios[${indice}].apertura`,
        "La hora debe tener el formato HH:MM (24 horas).",
      );
    }
    if (apertura >= cierre) {
      throw new ValidationError(
        `horarios[${indice}].cierre`,
        `La apertura (${apertura}) debe ser anterior al cierre (${cierre}) (M04).`,
      );
    }

    horarios.push({ dia: dia as DiaSemana, apertura, cierre });
  });

  const libreAcceso = requiredBoolean(body.libreAcceso, "libreAcceso");
  if (libreAcceso !== (horarios.length === 0)) {
    throw new ValidationError(
      "libreAcceso",
      horarios.length === 0
        ? "Un hito sin horarios debe ser de libre acceso (R03)."
        : "Un hito con horarios no puede ser de libre acceso (R03): destildá \"Libre acceso\" o quitá los horarios.",
    );
  }

  return {
    nombre,
    parroquia,
    municipio,
    estadoGeografico,
    estadoOperativo,
    libreAcceso,
    latitud,
    longitud,
    elevacion,
    categorias,
    horarios,
  };
}

export async function listHitos(
  filtros: HitoFiltros = {},
  executor: Queryable = db,
): Promise<HitoDto[]> {
  const condiciones: string[] = [];
  const parametros: unknown[] = [];

  if (filtros.q) {
    parametros.push(`%${filtros.q}%`);
    condiciones.push(`h.nombre_hito ILIKE $${parametros.length}`);
  }
  if (filtros.parroquia) {
    parametros.push(filtros.parroquia);
    condiciones.push(`h.nombre_parroquia = $${parametros.length}`);
  }
  if (filtros.estadoOperativo) {
    parametros.push(filtros.estadoOperativo);
    condiciones.push(`h.estado_operativo = $${parametros.length}`);
  }
  if (filtros.categoria) {
    parametros.push(filtros.categoria);
    condiciones.push(`EXISTS (
      SELECT 1 FROM hito_categoria hc
       WHERE (hc.nombre_hito, hc.nombre_parroquia, hc.nombre_municipio, hc.nombre_estado)
           = (h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado)
         AND hc.nombre_categoria = $${parametros.length}
    )`);
  }

  const sql = `
    SELECT ${COLUMNAS}
      FROM hito h
     ${condiciones.length > 0 ? `WHERE ${condiciones.join(" AND ")}` : ""}
     ORDER BY h.nombre_hito
  `;

  const result = await executor.query<HitoRow>(sql, parametros);
  return result.rows.map(mapHito);
}

export async function getHito(
  clave: HitoClave,
  executor: Queryable = db,
): Promise<HitoDto | null> {
  const result = await executor.query<HitoRow>(
    `SELECT ${COLUMNAS}
       FROM hito h
      WHERE (h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado)
          = ($1, $2, $3, $4)`,
    [clave.nombre, clave.parroquia, clave.municipio, clave.estado],
  );

  const row = result.rows[0];
  return row ? mapHito(row) : null;
}

async function insertarHijos(
  tx: Queryable,
  clave: HitoClave,
  datos: DatosHito,
): Promise<void> {
  if (datos.categorias.length > 0) {
    await tx.query(
      `INSERT INTO hito_categoria
         (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado, nombre_categoria)
       SELECT $1, $2, $3, $4, categoria
         FROM unnest($5::text[]) AS categoria`,
      [clave.nombre, clave.parroquia, clave.municipio, clave.estado, datos.categorias],
    );
  }

  if (datos.horarios.length > 0) {
    await tx.query(
      `INSERT INTO hito_horario
         (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
          dia, apertura, cierre)
       SELECT $1, $2, $3, $4, dia, apertura::time, cierre::time
         FROM unnest($5::text[], $6::text[], $7::text[]) AS t(dia, apertura, cierre)`,
      [
        clave.nombre,
        clave.parroquia,
        clave.municipio,
        clave.estado,
        datos.horarios.map((horario) => horario.dia),
        datos.horarios.map((horario) => horario.apertura),
        datos.horarios.map((horario) => horario.cierre),
      ],
    );
  }
}

async function borrarHijos(tx: Queryable, clave: HitoClave): Promise<void> {
  await tx.query(
    `DELETE FROM hito_categoria
      WHERE (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
          = ($1, $2, $3, $4)`,
    [clave.nombre, clave.parroquia, clave.municipio, clave.estado],
  );
  await tx.query(
    `DELETE FROM hito_horario
      WHERE (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
          = ($1, $2, $3, $4)`,
    [clave.nombre, clave.parroquia, clave.municipio, clave.estado],
  );
}

async function crearEnTx(tx: Queryable, datos: DatosHito): Promise<HitoDto> {
  await tx.query(
    `INSERT INTO hito
       (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
        estado_operativo, libre_acceso, latitud, longitud, elevacion)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      datos.nombre,
      datos.parroquia,
      datos.municipio,
      datos.estadoGeografico,
      datos.estadoOperativo,
      datos.libreAcceso,
      datos.latitud,
      datos.longitud,
      datos.elevacion,
    ],
  );

  const clave: HitoClave = {
    nombre: datos.nombre,
    parroquia: datos.parroquia,
    municipio: datos.municipio,
    estado: datos.estadoGeografico,
  };

  await insertarHijos(tx, clave, datos);

  const creado = await getHito(clave, tx);
  if (!creado) {
    throw new Error("El hito se insertó pero no se pudo leer de vuelta.");
  }
  return creado;
}

export async function createHito(
  input: unknown,
  executor?: Queryable,
): Promise<HitoDto> {
  const datos = parseHitoInput(input);
  if (executor) return crearEnTx(executor, datos);
  return withTransaction((tx) => crearEnTx(tx, datos));
}

async function actualizarEnTx(
  tx: Queryable,
  claveOriginal: HitoClave,
  datos: DatosHito,
): Promise<HitoDto | null> {
  const resultado = await tx.query<{ nombre_hito: string }>(
    `UPDATE hito
        SET nombre_hito      = $1,
            nombre_parroquia = $2,
            nombre_municipio = $3,
            nombre_estado    = $4,
            estado_operativo = $5,
            libre_acceso     = $6,
            latitud          = $7,
            longitud         = $8,
            elevacion        = $9
      WHERE (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
          = ($10, $11, $12, $13)
      RETURNING nombre_hito`,
    [
      datos.nombre,
      datos.parroquia,
      datos.municipio,
      datos.estadoGeografico,
      datos.estadoOperativo,
      datos.libreAcceso,
      datos.latitud,
      datos.longitud,
      datos.elevacion,
      claveOriginal.nombre,
      claveOriginal.parroquia,
      claveOriginal.municipio,
      claveOriginal.estado,
    ],
  );

  if (resultado.rows.length === 0) return null;

  // Si cambió la clave, el ON UPDATE CASCADE ya movió categorías y horarios.
  const claveNueva: HitoClave = {
    nombre: datos.nombre,
    parroquia: datos.parroquia,
    municipio: datos.municipio,
    estado: datos.estadoGeografico,
  };

  await borrarHijos(tx, claveNueva);
  await insertarHijos(tx, claveNueva, datos);

  return getHito(claveNueva, tx);
}

export async function updateHito(
  claveOriginal: HitoClave,
  input: unknown,
  executor?: Queryable,
): Promise<HitoDto | null> {
  const datos = parseHitoInput(input);
  if (executor) return actualizarEnTx(executor, claveOriginal, datos);
  return withTransaction((tx) => actualizarEnTx(tx, claveOriginal, datos));
}

async function borrarEnTx(tx: Queryable, clave: HitoClave): Promise<boolean> {
  const resultado = await tx.query<{ nombre_hito: string }>(
    `DELETE FROM hito
      WHERE (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
          = ($1, $2, $3, $4)
      RETURNING nombre_hito`,
    [clave.nombre, clave.parroquia, clave.municipio, clave.estado],
  );
  return resultado.rows.length > 0;
}

export async function deleteHito(
  clave: HitoClave,
  executor?: Queryable,
): Promise<boolean> {
  if (executor) return borrarEnTx(executor, clave);
  return withTransaction((tx) => borrarEnTx(tx, clave));
}
