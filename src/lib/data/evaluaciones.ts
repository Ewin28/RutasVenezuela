import type { Evaluacion } from "@/lib/types";

export const ELEMENTOS_EVALUABLES = [
  "Ruta del Cacao – Sucre",
  "Plaza Bolívar",
  "Teléfono Waraira",
  "Centro Histórico Coro",
  "Casa Natal Bolívar",
] as const;

export const evaluacionesSeed: Evaluacion[] = [
  {
    id: "EVA-001",
    codigo: "EV-5521",
    visitante: "J. Pérez",
    elemento: "Ruta del Cacao – Sucre",
    calificacion: 5,
    seguridad: 5,
    opinion: "Recorrido bien señalizado y el guía dominaba la historia del lugar.",
    verificado: true,
  },
  {
    id: "EVA-002",
    codigo: "EV-5519",
    visitante: "L. Torres",
    elemento: "Plaza Bolívar",
    calificacion: 4.5,
    seguridad: 5,
    opinion: "Muy limpio y seguro, aunque falta sombra al mediodía.",
    verificado: true,
  },
  {
    id: "EVA-003",
    codigo: "EV-5510",
    visitante: "M. Gómez",
    elemento: "Teléfono Waraira",
    calificacion: 4,
    seguridad: 5,
    opinion: "El sendero está en buen estado; la vista compensa la subida.",
    verificado: true,
  },
  {
    id: "EVA-004",
    codigo: "EV-5502",
    visitante: "A. Rangel",
    elemento: "Centro Histórico Coro",
    calificacion: 5,
    seguridad: 4,
    opinion: "Casco histórico impecable. Recomiendo ir temprano.",
    verificado: true,
  },
];
