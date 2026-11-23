import { db } from "@/lib/db";
import type { Queryable } from "@/server/queryable";

export type MunicipioDto = {
  nombreMunicipio: string;
  nombreEstado: string;
};

export type ParroquiaDto = {
  nombreParroquia: string;
  nombreMunicipio: string;
  nombreEstado: string;
};

export type CatalogosDto = {
  estados: string[];
  municipios: MunicipioDto[];
  parroquias: ParroquiaDto[];
  categorias: string[];
};

export async function getCatalogos(executor: Queryable = db): Promise<CatalogosDto> {
  const [estados, municipios, parroquias, categorias] = await Promise.all([
    executor.query<{ nombre_estado: string }>(
      "SELECT nombre_estado FROM estado ORDER BY nombre_estado",
    ),
    executor.query<MunicipioDto>(
      `SELECT nombre_municipio AS "nombreMunicipio",
              nombre_estado    AS "nombreEstado"
         FROM municipio
        ORDER BY nombre_estado, nombre_municipio`,
    ),
    executor.query<ParroquiaDto>(
      `SELECT nombre_parroquia AS "nombreParroquia",
              nombre_municipio AS "nombreMunicipio",
              nombre_estado    AS "nombreEstado"
         FROM parroquia
        ORDER BY nombre_estado, nombre_municipio, nombre_parroquia`,
    ),
    executor.query<{ nombre_categoria: string }>(
      "SELECT nombre_categoria FROM categoria ORDER BY nombre_categoria",
    ),
  ]);

  return {
    estados: estados.rows.map((row) => row.nombre_estado),
    municipios: municipios.rows,
    parroquias: parroquias.rows,
    categorias: categorias.rows.map((row) => row.nombre_categoria),
  };
}
