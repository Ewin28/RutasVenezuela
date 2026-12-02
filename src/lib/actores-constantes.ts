/**
 * Dominios fijos del módulo de actores (M46/R46, T09-T11). Viven fuera de
 * `src/server/actores.ts` para que las pantallas puedan importarlos sin
 * arrastrar el acceso a datos.
 */

export const RECURSOS = [
  "visitantes",
  "guias",
  "comercios",
  "instituciones",
  "validadores",
  "usuarios",
] as const;

export type Recurso = (typeof RECURSOS)[number];

export const GRUPOS_SANGUINEOS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

export const NIVELES_TERRITORIALES = [
  "nacional",
  "estadal",
  "municipal",
  "parroquial",
] as const;

export const TIPOS_VALIDADOR = ["COMERCIO", "GUIA"] as const;

export const TIPOS_USUARIO = [
  "COMERCIO",
  "GUIA",
  "VISITANTE",
  "INSTITUCION",
] as const;
