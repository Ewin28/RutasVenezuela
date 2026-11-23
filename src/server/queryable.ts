/**
 * Superficie mínima de consulta que necesita la capa de acceso a datos.
 *
 * La implementan tanto el pool de `pg` (src/lib/db.ts) como una transacción de
 * PGlite en las pruebas de integración (scripts/api-check.mjs). Gracias a esto
 * los repositorios se prueban sin un servidor PostgreSQL instalado.
 */
export type Queryable = {
  query<R = Record<string, unknown>>(
    text: string,
    params?: readonly unknown[],
  ): Promise<{ rows: R[] }>;
};
