import { DbNotConfiguredError } from "@/lib/db";
import { FirmaNoConfigurada } from "@/server/firma-credencial";
import { ValidationError } from "@/server/validation";

type PgError = {
  code?: string;
  constraint?: string;
  detail?: string;
  message?: string;
};

export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status });
}

export function fail(
  status: number,
  code: string,
  message: string,
  extra: Record<string, unknown> = {},
): Response {
  return Response.json({ error: { code, message, ...extra } }, { status });
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ValidationError("body", "El cuerpo de la petición no es JSON válido.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ValidationError("body", "El cuerpo debe ser un objeto JSON.");
  }
  return body as Record<string, unknown>;
}

/**
 * Traduce los errores de PostgreSQL y de validación a respuestas HTTP.
 * Para las restricciones del catálogo (R##, T##, M##) devuelve el nombre del
 * constraint, que es el identificador que usa la base para rechazar el dato.
 */
export function handleError(error: unknown): Response {
  if (error instanceof FirmaNoConfigurada) {
    return fail(503, "signing_not_configured", error.message);
  }
  if (error instanceof ValidationError) {
    return fail(400, "validation_error", error.message, { field: error.field });
  }

  if (error instanceof DbNotConfiguredError) {
    return fail(503, "db_not_configured", error.message);
  }

  const pg = error as PgError;

  switch (pg.code) {
    case "23514":
      return fail(400, "constraint_violation", pg.message ?? "Se violó una restricción.", {
        constraint: pg.constraint,
        detail: pg.detail,
      });
    case "23505":
      return fail(409, "unique_violation", pg.message ?? "El registro ya existe.", {
        constraint: pg.constraint,
        detail: pg.detail,
      });
    case "23503":
      return fail(
        409,
        "foreign_key_violation",
        pg.message ?? "El registro referenciado no existe.",
        { constraint: pg.constraint, detail: pg.detail },
      );
    case "23502":
      return fail(400, "not_null_violation", pg.message ?? "Falta un valor obligatorio.", {
        constraint: pg.constraint,
      });
    case "22P02":
      return fail(400, "invalid_input", "Algún valor tiene un formato inválido.", {
        detail: pg.message,
      });
    case "42P01":
      return fail(
        500,
        "schema_missing",
        "Falta aplicar el esquema: ejecutá db/01_drop.sql, db/02_schema.sql y db/03_seed.sql.",
      );
    case "3D000":
      return fail(503, "database_missing", "La base de datos configurada no existe.");
    default:
      break;
  }

  if (typeof pg.code === "string" && pg.code.startsWith("ECONN")) {
    return fail(503, "db_unreachable", "No se pudo conectar a PostgreSQL.", {
      detail: pg.message,
    });
  }

  return fail(
    500,
    "internal_error",
    error instanceof Error ? error.message : "Error inesperado.",
  );
}
