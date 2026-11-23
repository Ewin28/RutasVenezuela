import type {
  AfluenciaRow,
  ExperienciaVigenteRow,
  IncidenciaZonaRow,
} from "@/lib/types";

export const afluenciaSeed: AfluenciaRow[] = [
  {
    id: "AFL-001",
    ruta: "Ruta del Cacao – Sucre",
    visitantes: 1248,
    horarioPico: "10:00–12:00",
    variacion: 12,
  },
  {
    id: "AFL-002",
    ruta: "Centro Histórico Coro",
    visitantes: 876,
    horarioPico: "09:00–11:00",
    variacion: -4,
  },
  {
    id: "AFL-003",
    ruta: "Teleférico Waraira",
    visitantes: 2103,
    horarioPico: "14:00–16:00",
    variacion: 8,
  },
];

export const incidenciasZonaSeed: IncidenciaZonaRow[] = [
  {
    id: "ZON-001",
    zona: "Catedral, Caracas",
    activas: 3,
    critico: 1,
    medio: 1,
    bajo: 1,
    tiempoPromedio: "4.2 días",
  },
  {
    id: "ZON-002",
    zona: "San José, Mérida",
    activas: 1,
    critico: 0,
    medio: 0,
    bajo: 1,
    tiempoPromedio: "1.5 días",
  },
  {
    id: "ZON-003",
    zona: "Boulevard, Coro",
    activas: 2,
    critico: 0,
    medio: 1,
    bajo: 1,
    tiempoPromedio: "3.0 días",
  },
  {
    id: "ZON-004",
    zona: "El Recreo, Caracas",
    activas: 0,
    critico: 0,
    medio: 0,
    bajo: 0,
    tiempoPromedio: "—",
  },
];

export const experienciasVigentesSeed: ExperienciaVigenteRow[] = [
  {
    id: "EXP-001",
    experiencia: "Combo Casco Histórico",
    comercio: "Café Colonial",
    inicio: "2026-11-01",
    fin: "2026-11-30",
    cupoUsado: 40,
    cupoTotal: 50,
    descuento: 15,
  },
  {
    id: "EXP-002",
    experiencia: "Tour Teleférico + Almuerzo",
    comercio: "Restaurante Ávila",
    inicio: "2026-10-15",
    fin: "2026-12-15",
    cupoUsado: 12,
    cupoTotal: 20,
    descuento: 10,
  },
  {
    id: "EXP-003",
    experiencia: "Ruta del Cacao Premium",
    comercio: "Hacienda El Cacao",
    inicio: "2026-10-01",
    fin: "2026-12-31",
    cupoUsado: 8,
    cupoTotal: 15,
    descuento: 20,
  },
];
