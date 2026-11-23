import type { Ruta } from "@/lib/types";

export const DIFICULTADES = ["Baja", "Media", "Alta"] as const;

export const GUIA_OPTIONS = [
  "Ana Rangel",
  "Luis Torres",
  "María Gómez",
  "Jorge Pérez",
] as const;

export const rutasSeed: Ruta[] = [
  {
    id: "RUT-001",
    nombre: "Ruta del Cacao – Sucre",
    tipo: "Fija",
    duracionMin: 180,
    mejorHorario: "08:00",
    dificultad: "Media",
    guias: ["Ana Rangel", "Luis Torres"],
    itinerario: [
      { id: "PIT-001", orden: 1, nombre: "Plaza Bolívar", clase: "Hito" },
      { id: "PIT-002", orden: 2, nombre: "Parada Metro Catedral", clase: "Parada" },
      { id: "PIT-003", orden: 3, nombre: "Casa Natal Bolívar", clase: "Hito" },
    ],
  },
  {
    id: "RUT-002",
    nombre: "Centro Histórico Coro",
    tipo: "Fija",
    duracionMin: 120,
    mejorHorario: "09:00",
    dificultad: "Baja",
    guias: ["María Gómez"],
    itinerario: [
      { id: "PIT-004", orden: 1, nombre: "Antigua Aduana de Coro", clase: "Hito" },
      { id: "PIT-005", orden: 2, nombre: "Parada Terminal Coro", clase: "Parada" },
    ],
  },
  {
    id: "RUT-003",
    nombre: "Mi recorrido Andes",
    tipo: "Dinámica",
    duracionMin: 90,
    mejorHorario: "07:00",
    dificultad: "Alta",
    guias: [],
    itinerario: [
      { id: "PIT-006", orden: 1, nombre: "Parque Los Caobos", clase: "Hito" },
    ],
  },
];
