export class ValidationError extends Error {
  readonly field: string;

  constructor(field: string, message: string) {
    super(message);
    this.field = field;
    this.name = "ValidationError";
  }
}

export function requiredString(value: unknown, field: string, maxLength = 200): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new ValidationError(field, `El campo "${field}" es obligatorio.`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    throw new ValidationError(
      field,
      `El campo "${field}" supera los ${maxLength} caracteres.`,
    );
  }
  return trimmed;
}

export function optionalString(
  value: unknown,
  field: string,
  maxLength = 200,
): string | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  return requiredString(value, field, maxLength);
}

export function requiredNumber(value: unknown, field: string): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (typeof value === "string" && value.trim() === "") {
    throw new ValidationError(field, `El campo "${field}" es obligatorio.`);
  }
  if (value === null || value === undefined || !Number.isFinite(parsed)) {
    throw new ValidationError(field, `El campo "${field}" debe ser numérico.`);
  }
  return parsed;
}

export function requiredNumberInRange(
  value: unknown,
  field: string,
  min: number,
  max: number,
): number {
  const parsed = requiredNumber(value, field);
  if (parsed < min || parsed > max) {
    throw new ValidationError(
      field,
      `El campo "${field}" debe estar entre ${min} y ${max}.`,
    );
  }
  return parsed;
}

export function optionalNumber(value: unknown, field: string): number | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  return requiredNumber(value, field);
}

export function requiredBoolean(value: unknown, field: string): boolean {
  if (typeof value === "boolean") return value;
  if (value === "true") return true;
  if (value === "false") return false;
  throw new ValidationError(field, `El campo "${field}" debe ser verdadero o falso.`);
}

export function optionalBoolean(value: unknown, field: string): boolean | undefined {
  if (value === undefined || value === null) return undefined;
  return requiredBoolean(value, field);
}

export function requiredEnum<T extends string>(
  value: unknown,
  field: string,
  allowed: readonly T[],
): T {
  const candidate = requiredString(value, field);
  if (!allowed.includes(candidate as T)) {
    throw new ValidationError(
      field,
      `El campo "${field}" debe ser uno de: ${allowed.join(", ")}.`,
    );
  }
  return candidate as T;
}

export function optionalStringArray(
  value: unknown,
  field: string,
  maxLength = 200,
): string[] | undefined {
  if (value === undefined || value === null) return undefined;
  if (!Array.isArray(value)) {
    throw new ValidationError(field, `El campo "${field}" debe ser una lista.`);
  }
  return value.map((item, index) =>
    requiredString(item, `${field}[${index}]`, maxLength),
  );
}
