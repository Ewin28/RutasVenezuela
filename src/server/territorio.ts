import { db, withTransaction } from "@/lib/db";
import type { Queryable } from "@/server/queryable";
import { ValidationError, requiredString } from "@/server/validation";

export const NIVELES = ["estados", "municipios", "parroquias"] as const;
export type Nivel = (typeof NIVELES)[number];

const SEPARADOR = "~";
const MAXIMO_NOMBRE = 60;

export type EstadoDto = {
  id: string;
  nombre: string;
  municipios: number;
  parroquias: number;
};

export type MunicipioDto = {
  id: string;
  nombre: string;
  estado: string;
  parroquias: number;
};

export type ParroquiaDto = {
  id: string;
  nombre: string;
  municipio: string;
  estado: string;
  hitos: number;
};

export type TerritorioDto = {
  estados: EstadoDto[];
  municipios: MunicipioDto[];
  parroquias: ParroquiaDto[];
};

export type ClaveEstado = { nombre: string };
export type ClaveMunicipio = { nombre: string; estado: string };
export type ClaveParroquia = { nombre: string; municipio: string; estado: string };

type FilaEstado = { nombre: string; municipios: number; parroquias: number };
type FilaMunicipio = { nombre: string; estado: string; parroquias: number };
type FilaParroquia = {
  nombre: string;
  municipio: string;
  estado: string;
  hitos: number;
};

const CONSULTA_ESTADOS = `
  SELECT e.nombre_estado AS nombre,
         (SELECT count(*)::int
            FROM municipio m
           WHERE m.nombre_estado = e.nombre_estado) AS municipios,
         (SELECT count(*)::int
            FROM parroquia p
           WHERE p.nombre_estado = e.nombre_estado) AS parroquias
    FROM estado e
   ORDER BY e.nombre_estado
`;

const CONSULTA_MUNICIPIOS = `
  SELECT m.nombre_municipio AS nombre,
         m.nombre_estado    AS estado,
         (SELECT count(*)::int
            FROM parroquia p
           WHERE p.nombre_municipio = m.nombre_municipio
             AND p.nombre_estado    = m.nombre_estado) AS parroquias
    FROM municipio m
   ORDER BY m.nombre_estado, m.nombre_municipio
`;

const CONSULTA_PARROQUIAS = `
  SELECT p.nombre_parroquia AS nombre,
         p.nombre_municipio AS municipio,
         p.nombre_estado    AS estado,
         (SELECT count(*)::int
            FROM hito h
           WHERE h.nombre_parroquia = p.nombre_parroquia
             AND h.nombre_municipio = p.nombre_municipio
             AND h.nombre_estado    = p.nombre_estado) AS hitos
    FROM parroquia p
   ORDER BY p.nombre_estado, p.nombre_municipio, p.nombre_parroquia
`;

/**
 * La clave primaria de estado, municipio y parroquia es compuesta. Para
 * exponerla en una URL se codifican sus partes separadas por "~", igual que
 * la clave de hito.
 */
function codificar(...partes: string[]): string {
  return partes.map((parte) => encodeURIComponent(parte)).join(SEPARADOR);
}

function decodificar(raw: string, cantidad: number, etiqueta: string): string[] {
  const partes = raw.split(SEPARADOR);
  if (partes.length !== cantidad) {
    throw new ValidationError(
      "clave",
      `La clave de ${etiqueta} debe tener ${cantidad} ${cantidad === 1 ? "parte" : "partes"}.`,
    );
  }

  let valores: string[];
  try {
    valores = partes.map((parte) => decodeURIComponent(parte));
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

export function parseNivel(raw: string): Nivel {
  if (!NIVELES.includes(raw as Nivel)) {
    throw new ValidationError("nivel", `El nivel debe ser uno de: ${NIVELES.join(", ")}.`);
  }
  return raw as Nivel;
}

export function parseClaveEstado(raw: string): ClaveEstado {
  const [nombre] = decodificar(raw, 1, "estado");
  return { nombre };
}

export function parseClaveMunicipio(raw: string): ClaveMunicipio {
  const [nombre, estado] = decodificar(raw, 2, "municipio");
  return { nombre, estado };
}

export function parseClaveParroquia(raw: string): ClaveParroquia {
  const [nombre, municipio, estado] = decodificar(raw, 3, "parroquia");
  return { nombre, municipio, estado };
}

function leerObjeto(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new ValidationError("body", "El cuerpo debe ser un objeto JSON.");
  }
  return input as Record<string, unknown>;
}

function parte(valor: unknown, campo: string): string {
  const texto = requiredString(valor, campo, MAXIMO_NOMBRE);
  if (texto.includes(SEPARADOR)) {
    throw new ValidationError(campo, `El campo "${campo}" no puede contener el carácter "~".`);
  }
  return texto;
}

export type DatosEstado = { nombre: string };
export type DatosMunicipio = { nombre: string; estado: string };
export type DatosParroquia = { nombre: string; municipio: string; estado: string };

function parsearEstado(input: unknown): DatosEstado {
  const body = leerObjeto(input);
  return { nombre: parte(body.nombre, "nombre") };
}

function parsearMunicipio(input: unknown): DatosMunicipio {
  const body = leerObjeto(input);
  return {
    nombre: parte(body.nombre, "nombre"),
    estado: parte(body.estado, "estado"),
  };
}

function parsearParroquia(input: unknown): DatosParroquia {
  const body = leerObjeto(input);
  return {
    nombre: parte(body.nombre, "nombre"),
    municipio: parte(body.municipio, "municipio"),
    estado: parte(body.estado, "estado"),
  };
}

export async function listarTerritorio(
  executor: Queryable = db,
): Promise<TerritorioDto> {
  const [estados, municipios, parroquias] = await Promise.all([
    executor.query<FilaEstado>(CONSULTA_ESTADOS),
    executor.query<FilaMunicipio>(CONSULTA_MUNICIPIOS),
    executor.query<FilaParroquia>(CONSULTA_PARROQUIAS),
  ]);

  return {
    estados: estados.rows.map((fila) => ({
      id: codificar(fila.nombre),
      nombre: fila.nombre,
      municipios: fila.municipios,
      parroquias: fila.parroquias,
    })),
    municipios: municipios.rows.map((fila) => ({
      id: codificar(fila.nombre, fila.estado),
      nombre: fila.nombre,
      estado: fila.estado,
      parroquias: fila.parroquias,
    })),
    parroquias: parroquias.rows.map((fila) => ({
      id: codificar(fila.nombre, fila.municipio, fila.estado),
      nombre: fila.nombre,
      municipio: fila.municipio,
      estado: fila.estado,
      hitos: fila.hitos,
    })),
  };
}

function esViolacionDeClaveForanea(error: unknown): boolean {
  // PostgreSQL usa 23503 para NO ACTION y 23001 para ON DELETE RESTRICT.
  const codigo = (error as { code?: string } | null)?.code;
  return codigo === "23503" || codigo === "23001";
}

export type TerritorioRegistro = EstadoDto | MunicipioDto | ParroquiaDto;

async function crearEnTx(
  tx: Queryable,
  nivel: Nivel,
  input: unknown,
): Promise<TerritorioRegistro> {
  if (nivel === "estados") {
    const datos = parsearEstado(input);
    const primerMunicipio = requiredString(
      (input as Record<string, unknown>).primerMunicipio,
      "primerMunicipio",
      60,
    );
    const primerParroquia = requiredString(
      (input as Record<string, unknown>).primerParroquia,
      "primerParroquia",
      60,
    );
    await tx.query("INSERT INTO estado (nombre_estado) VALUES ($1)", [datos.nombre]);
    await tx.query(
      "INSERT INTO municipio (nombre_municipio, nombre_estado) VALUES ($1, $2)",
      [primerMunicipio, datos.nombre],
    );
    await tx.query(
      `INSERT INTO parroquia (nombre_parroquia, nombre_municipio, nombre_estado)
       VALUES ($1, $2, $3)`,
      [primerParroquia, primerMunicipio, datos.nombre],
    );
    const creado = (await listarTerritorio(tx)).estados.find(
      (estado) => estado.nombre === datos.nombre,
    );
    if (!creado) throw new Error("El estado se insertó pero no se pudo leer de vuelta.");
    return creado;
  }

  if (nivel === "municipios") {
    const datos = parsearMunicipio(input);
    const primerParroquia = requiredString(
      (input as Record<string, unknown>).primerParroquia,
      "primerParroquia",
      60,
    );
    await tx.query(
      "INSERT INTO municipio (nombre_municipio, nombre_estado) VALUES ($1, $2)",
      [datos.nombre, datos.estado],
    );
    await tx.query(
      `INSERT INTO parroquia (nombre_parroquia, nombre_municipio, nombre_estado)
       VALUES ($1, $2, $3)`,
      [primerParroquia, datos.nombre, datos.estado],
    );
    const creado = (await listarTerritorio(tx)).municipios.find(
      (municipio) => municipio.nombre === datos.nombre && municipio.estado === datos.estado,
    );
    if (!creado) throw new Error("El municipio se insertó pero no se pudo leer de vuelta.");
    return creado;
  }

  const datos = parsearParroquia(input);
  await tx.query(
    `INSERT INTO parroquia (nombre_parroquia, nombre_municipio, nombre_estado)
     VALUES ($1, $2, $3)`,
    [datos.nombre, datos.municipio, datos.estado],
  );
  const creado = (await listarTerritorio(tx)).parroquias.find(
    (parroquia) =>
      parroquia.nombre === datos.nombre &&
      parroquia.municipio === datos.municipio &&
      parroquia.estado === datos.estado,
  );
  if (!creado) throw new Error("La parroquia se insertó pero no se pudo leer de vuelta.");
  return creado;
}

export async function crearTerritorio(
  nivel: Nivel,
  input: unknown,
  executor?: Queryable,
): Promise<TerritorioRegistro> {
  if (executor) return crearEnTx(executor, nivel, input);
  return withTransaction((tx) => crearEnTx(tx, nivel, input));
}

async function actualizarEnTx(
  tx: Queryable,
  nivel: Nivel,
  claveRaw: string,
  input: unknown,
): Promise<TerritorioRegistro | null> {
  if (nivel === "estados") {
    const clave = parseClaveEstado(claveRaw);
    const datos = parsearEstado(input);
    const resultado = await tx.query(
      `UPDATE estado SET nombre_estado = $1
        WHERE nombre_estado = $2
        RETURNING nombre_estado`,
      [datos.nombre, clave.nombre],
    );
    if (resultado.rows.length === 0) return null;
    return (
      (await listarTerritorio(tx)).estados.find((estado) => estado.nombre === datos.nombre) ??
      null
    );
  }

  if (nivel === "municipios") {
    const clave = parseClaveMunicipio(claveRaw);
    const datos = parsearMunicipio(input);
    const resultado = await tx.query(
      `UPDATE municipio
          SET nombre_municipio = $1,
              nombre_estado    = $2
        WHERE nombre_municipio = $3
          AND nombre_estado    = $4
        RETURNING nombre_municipio`,
      [datos.nombre, datos.estado, clave.nombre, clave.estado],
    );
    if (resultado.rows.length === 0) return null;
    return (
      (await listarTerritorio(tx)).municipios.find(
        (municipio) =>
          municipio.nombre === datos.nombre && municipio.estado === datos.estado,
      ) ?? null
    );
  }

  const clave = parseClaveParroquia(claveRaw);
  const datos = parsearParroquia(input);
  const resultado = await tx.query(
    `UPDATE parroquia
        SET nombre_parroquia = $1,
            nombre_municipio = $2,
            nombre_estado    = $3
      WHERE nombre_parroquia = $4
        AND nombre_municipio = $5
        AND nombre_estado    = $6
      RETURNING nombre_parroquia`,
    [
      datos.nombre,
      datos.municipio,
      datos.estado,
      clave.nombre,
      clave.municipio,
      clave.estado,
    ],
  );
  if (resultado.rows.length === 0) return null;
  return (
    (await listarTerritorio(tx)).parroquias.find(
      (parroquia) =>
        parroquia.nombre === datos.nombre &&
        parroquia.municipio === datos.municipio &&
        parroquia.estado === datos.estado,
    ) ?? null
  );
}

export async function actualizarTerritorio(
  nivel: Nivel,
  claveRaw: string,
  input: unknown,
  executor?: Queryable,
): Promise<TerritorioRegistro | null> {
  if (executor) return actualizarEnTx(executor, nivel, claveRaw, input);
  return withTransaction((tx) => actualizarEnTx(tx, nivel, claveRaw, input));
}

function mensajeDeDependencia(nivel: Nivel): string {
  switch (nivel) {
    case "estados":
      return "No se puede eliminar el estado porque tiene municipios u otros registros asociados.";
    case "municipios":
      return "No se puede eliminar el municipio porque tiene parroquias o rutas asociadas.";
    case "parroquias":
      return "No se puede eliminar la parroquia porque tiene hitos u otros registros asociados.";
  }
}

async function eliminarEnTx(
  tx: Queryable,
  nivel: Nivel,
  claveRaw: string,
): Promise<boolean> {
  try {
    if (nivel === "estados") {
      const clave = parseClaveEstado(claveRaw);
      const resultado = await tx.query(
        "DELETE FROM estado WHERE nombre_estado = $1 RETURNING nombre_estado",
        [clave.nombre],
      );
      return resultado.rows.length > 0;
    }

    if (nivel === "municipios") {
      const clave = parseClaveMunicipio(claveRaw);
      const resultado = await tx.query(
        `DELETE FROM municipio
          WHERE nombre_municipio = $1
            AND nombre_estado    = $2
          RETURNING nombre_municipio`,
        [clave.nombre, clave.estado],
      );
      return resultado.rows.length > 0;
    }

    const clave = parseClaveParroquia(claveRaw);
    const resultado = await tx.query(
      `DELETE FROM parroquia
        WHERE nombre_parroquia = $1
          AND nombre_municipio = $2
          AND nombre_estado    = $3
        RETURNING nombre_parroquia`,
      [clave.nombre, clave.municipio, clave.estado],
    );
    return resultado.rows.length > 0;
  } catch (error) {
    if (esViolacionDeClaveForanea(error)) {
      throw new ValidationError("clave", mensajeDeDependencia(nivel));
    }
    throw error;
  }
}

export async function eliminarTerritorio(
  nivel: Nivel,
  claveRaw: string,
  executor?: Queryable,
): Promise<boolean> {
  if (executor) return eliminarEnTx(executor, nivel, claveRaw);
  return withTransaction((tx) => eliminarEnTx(tx, nivel, claveRaw));
}
