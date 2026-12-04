import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const PREFIJO = "scrypt";
const LARGO_HASH = 64;

/**
 * Guarda la contraseña como `scrypt$sal$hash`.
 *
 * Es el mismo formato que usa la API de actores para crear y editar usuarios,
 * así el inicio de sesión puede verificar cualquier cuenta de la base.
 */
export function hashearContrasena(contrasena: string): string {
  const sal = randomBytes(16).toString("hex");
  const hash = scryptSync(contrasena, sal, LARGO_HASH).toString("hex");
  return `${PREFIJO}$${sal}$${hash}`;
}

/**
 * Verifica una contraseña contra el valor almacenado sin filtrar tiempos:
 * primero valida el formato y después compara los bytes con `timingSafeEqual`.
 */
export function verificarContrasena(contrasena: string, almacenada: string): boolean {
  const partes = almacenada.split("$");
  if (partes.length !== 3 || partes[0] !== PREFIJO) return false;

  const [, sal, esperada] = partes;
  if (!sal || !esperada) return false;

  const calculada = scryptSync(contrasena, sal, LARGO_HASH);
  const guardada = Buffer.from(esperada, "hex");
  if (guardada.length !== calculada.length) return false;

  return timingSafeEqual(calculada, guardada);
}
