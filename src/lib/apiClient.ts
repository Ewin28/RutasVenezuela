"use client";

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly field?: string;
  readonly constraint?: string;

  constructor(
    message: string,
    options: { code: string; status: number; field?: string; constraint?: string },
  ) {
    super(message);
    this.name = "ApiError";
    this.code = options.code;
    this.status = options.status;
    this.field = options.field;
    this.constraint = options.constraint;
  }
}

type ErrorBody = {
  error?: {
    code?: string;
    message?: string;
    field?: string;
    constraint?: string;
  };
};

async function unwrap<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    // Sin cuerpo JSON: se reporta por el status.
  }

  if (!response.ok) {
    const detalle = (body ?? {}) as ErrorBody;
    throw new ApiError(
      detalle.error?.message ?? `La petición falló con estado ${response.status}.`,
      {
        code: detalle.error?.code ?? "http_error",
        status: response.status,
        field: detalle.error?.field,
        constraint: detalle.error?.constraint,
      },
    );
  }

  return body as T;
}

export async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(path, { headers: { Accept: "application/json" } });
  return unwrap<T>(response);
}

export async function apiSend<T>(
  path: string,
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  body?: unknown,
): Promise<T> {
  const response = await fetch(path, {
    method,
    headers: {
      Accept: "application/json",
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return unwrap<T>(response);
}

export function describeApiError(error: unknown): string {
  if (error instanceof ApiError) {
    const sufijo = error.constraint ? ` · ${error.constraint}` : "";
    return `${error.message}${sufijo}`;
  }
  if (error instanceof Error) return error.message;
  return "Error inesperado al hablar con la API.";
}
