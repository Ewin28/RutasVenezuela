import { Pool, type PoolClient } from "pg";
import type { Queryable } from "@/server/queryable";

export class DbNotConfiguredError extends Error {
  constructor() {
    super(
      "DATABASE_URL no está definida. Copiá .env.example a .env.local y apuntá a tu PostgreSQL local.",
    );
    this.name = "DbNotConfiguredError";
  }
}

const globalForDb = globalThis as unknown as { rvPool?: Pool };

export function isDbConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new DbNotConfiguredError();
  }

  if (!globalForDb.rvPool) {
    globalForDb.rvPool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      application_name: "rutasvenezuela-web",
    });
  }

  return globalForDb.rvPool;
}

function wrap(client: Pool | PoolClient): Queryable {
  return {
    async query<R = Record<string, unknown>>(
      text: string,
      params: readonly unknown[] = [],
    ) {
      const result = await client.query(text, params as unknown[]);
      return { rows: result.rows as R[] };
    },
  };
}

/**
 * Ejecutor por defecto: el pool compartido. Cada consulta toma una conexión
 * y la devuelve al terminar, así que no hay estado transaccional entre llamadas.
 */
export const db: Queryable = {
  query: (text, params) => wrap(getPool()).query(text, params),
};

/**
 * Abre una transacción y entrega un ejecutor atado a ella. Todo lo que se haga
 * con ese ejecutor se confirma junto o se revierte junto: lo necesitan las
 * operaciones que tocan hito + hito_categoria + hito_horario, porque las
 * restricciones diferidas (M03) se evalúan recién en el COMMIT.
 */
export async function withTransaction<T>(
  work: (tx: Queryable) => Promise<T>,
): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await work(wrap(client));
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
