import { ValidationError, optionalString } from "@/server/validation";

/** Valida una fecha AAAA-MM-DD opcional y la devuelve tal cual. */
export function fechaOpcional(valor: unknown, campo: string): string | undefined {
  const texto = optionalString(valor, campo, 10);
  if (!texto) return undefined;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    throw new ValidationError(campo, `El campo "${campo}" debe tener el formato AAAA-MM-DD.`);
  }
  const fecha = new Date(`${texto}T00:00:00Z`);
  if (Number.isNaN(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== texto) {
    throw new ValidationError(campo, `El campo "${campo}" no es una fecha válida.`);
  }
  return texto;
}
