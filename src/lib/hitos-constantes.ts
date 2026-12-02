/**
 * Constantes del módulo Patrimonio que también usan las pantallas del
 * navegador. Viven fuera de `src/server/hitos.ts` para que los componentes
 * cliente puedan importarlas sin arrastrar el acceso a datos (ni `pg`).
 */

export const ESTADOS_OPERATIVOS = [
  "disponible",
  "en restauración",
  "clausurado temporalmente",
  "cerrado permanentemente",
] as const;

export type EstadoOperativo = (typeof ESTADOS_OPERATIVOS)[number];

export const DIAS_SEMANA = [
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
  "domingo",
] as const;

export type DiaSemana = (typeof DIAS_SEMANA)[number];

/** "miércoles" → "Miércoles", para las listas de la interfaz. */
export function capitalizarDia(dia: string): string {
  return dia.charAt(0).toUpperCase() + dia.slice(1);
}
