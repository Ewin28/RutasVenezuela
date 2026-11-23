import { db, isDbConfigured } from "@/lib/db";

export type SaludDto = {
  ok: boolean;
  database: "conectada" | "no_configurada" | "inaccesible";
  version?: string;
  tablas?: Record<string, number>;
  error?: string;
};

/**
 * Comprobación de estado del backend. Sirve para que el front muestre si está
 * leyendo de PostgreSQL o cayendo a datos de ejemplo, y para diagnosticar la
 * instalación sin abrir un cliente SQL.
 */
export async function getSalud(): Promise<SaludDto> {
  if (!isDbConfigured()) {
    return { ok: false, database: "no_configurada" };
  }

  try {
    const version = await db.query<{ version: string }>("SELECT version() AS version");
    const conteos = await db.query<{
      hitos: string;
      categorias: string;
      parroquias: string;
      eventos: string;
    }>(`SELECT
          (SELECT count(*) FROM hito)       AS hitos,
          (SELECT count(*) FROM categoria)  AS categorias,
          (SELECT count(*) FROM parroquia)  AS parroquias,
          (SELECT count(*) FROM evento)     AS eventos`);

    const fila = conteos.rows[0];
    return {
      ok: true,
      database: "conectada",
      version: version.rows[0]?.version,
      tablas: {
        hitos: Number(fila?.hitos ?? 0),
        categorias: Number(fila?.categorias ?? 0),
        parroquias: Number(fila?.parroquias ?? 0),
        eventos: Number(fila?.eventos ?? 0),
      },
    };
  } catch (error) {
    return {
      ok: false,
      database: "inaccesible",
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
