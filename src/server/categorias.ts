import { db } from "@/lib/db";
import type { Queryable } from "@/server/queryable";
import { ValidationError, optionalString, requiredString } from "@/server/validation";

const MAXIMO_NOMBRE = 40;
const MAXIMO_DESCRIPCION = 2000;

export type CategoriaDto = {
  id: string;
  nombre: string;
  descripcion: string | null;
  hitos: number;
  rutas: number;
};

type FilaCategoria = {
  nombre_categoria: string;
  descripcion: string | null;
  hitos: number;
  rutas: number;
};

const CONSULTA = `
  SELECT c.nombre_categoria,
         c.descripcion,
         (SELECT count(*)::int FROM hito_categoria hc
           WHERE hc.nombre_categoria = c.nombre_categoria) AS hitos,
         (SELECT count(*)::int FROM ruta_categoria rc
           WHERE rc.nombre_categoria = c.nombre_categoria) AS rutas
    FROM categoria c
`;

function mapCategoria(fila: FilaCategoria): CategoriaDto {
  return {
    id: fila.nombre_categoria,
    nombre: fila.nombre_categoria,
    descripcion: fila.descripcion,
    hitos: fila.hitos,
    rutas: fila.rutas,
  };
}

export async function listarCategorias(
  executor: Queryable = db,
): Promise<CategoriaDto[]> {
  const { rows } = await executor.query<FilaCategoria>(
    `${CONSULTA} ORDER BY c.nombre_categoria`,
  );
  return rows.map(mapCategoria);
}

export async function obtenerCategoria(
  nombre: string,
  executor: Queryable = db,
): Promise<CategoriaDto | null> {
  const { rows } = await executor.query<FilaCategoria>(
    `${CONSULTA} WHERE c.nombre_categoria = $1`,
    [nombre],
  );
  return rows[0] ? mapCategoria(rows[0]) : null;
}

type DatosCategoria = { nombre: string; descripcion: string | undefined };

function parsear(input: unknown): DatosCategoria {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new ValidationError("body", "El cuerpo debe ser un objeto JSON.");
  }
  const body = input as Record<string, unknown>;
  return {
    nombre: requiredString(body.nombre, "nombre", MAXIMO_NOMBRE),
    descripcion: optionalString(body.descripcion, "descripcion", MAXIMO_DESCRIPCION),
  };
}

export async function crearCategoria(
  input: unknown,
  executor: Queryable = db,
): Promise<CategoriaDto> {
  const datos = parsear(input);
  await executor.query(
    "INSERT INTO categoria (nombre_categoria, descripcion) VALUES ($1, $2)",
    [datos.nombre, datos.descripcion ?? null],
  );
  const creada = await obtenerCategoria(datos.nombre, executor);
  if (!creada) throw new Error("La categoría se guardó pero no se pudo leer de vuelta.");
  return creada;
}

export async function actualizarCategoria(
  nombreAnterior: string,
  input: unknown,
  executor: Queryable = db,
): Promise<CategoriaDto | null> {
  const datos = parsear(input);
  const resultado = await executor.query(
    `UPDATE categoria
        SET nombre_categoria = $1,
            descripcion      = $2
      WHERE nombre_categoria = $3
      RETURNING nombre_categoria`,
    [datos.nombre, datos.descripcion ?? null, nombreAnterior],
  );
  if (resultado.rows.length === 0) return null;
  const actualizada = await obtenerCategoria(datos.nombre, executor);
  if (!actualizada) throw new Error("La categoría se guardó pero no se pudo leer de vuelta.");
  return actualizada;
}

export async function eliminarCategoria(
  nombre: string,
  executor: Queryable = db,
): Promise<boolean> {
  try {
    const resultado = await executor.query(
      "DELETE FROM categoria WHERE nombre_categoria = $1 RETURNING nombre_categoria",
      [nombre],
    );
    return resultado.rows.length > 0;
  } catch (error) {
    const codigo = (error as { code?: string } | null)?.code;
    if (codigo === "23503" || codigo === "23001") {
      throw new ValidationError(
        "nombre",
        "No se puede eliminar la categoría porque tiene hitos o rutas asociadas.",
      );
    }
    throw error;
  }
}
