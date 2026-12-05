/**
 * Dominios fijos de movilidad (R16, R17 y R20). Viven fuera de
 * `src/server/movilidad.ts` para que las pantallas puedan importarlos sin
 * arrastrar el acceso a datos.
 */

export const TIPOS_VIA = [
  "calle",
  "avenida",
  "bulevar",
  "caminera",
  "sendero",
  "puente",
  "escalinata",
] as const;

export const ESTADOS_VIA = [
  "operativa",
  "cierre parcial",
  "cierre total por mantenimiento",
] as const;

export const MODOS_VIA = [
  "a pie",
  "bicicleta",
  "transporte público",
  "vehículo adaptado",
  "vehículo particular",
] as const;

export const MODALIDADES_PARADA = [
  "metro",
  "autobús urbano",
  "embarcadero lacustre",
  "embarcadero costero",
  "transporte por cable",
] as const;

export const ESTADOS_PARADA = [
  "activa",
  "en mantenimiento",
  "fuera de servicio",
] as const;

/** Equipamiento de una parada: atributo multivaluado con dominio cerrado. */
export const EQUIPAMIENTOS_PARADA = [
  "techo",
  "iluminacion",
  "taquilla",
  "vigilancia",
  "estacionamiento",
  "bicicletas",
] as const;
