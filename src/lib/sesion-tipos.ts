/**
 * Tipos y etiquetas de la sesión que también usa el cliente.
 *
 * Este archivo no importa Node ni la base: lo pueden importar los shells y los
 * formularios sin arrastrar `node:crypto` al bundle del navegador.
 */

export type RolSesion = "empleado" | "visitante";

export type Sesion = {
  rol: RolSesion;
  usuario: string;
  nombre: string;
  tipo: string;
  exp: number;
};

export const ETIQUETA_TIPO: Record<string, string> = {
  GUIA: "Guía",
  COMERCIO: "Comercio",
  INSTITUCION: "Institución",
  VISITANTE: "Visitante",
};

export function iniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  const inicial = partes[0]?.[0] ?? "";
  const segundo = partes[1]?.[0] ?? "";
  return `${inicial}${segundo}`.toUpperCase();
}
