import type { Credencial } from "@/lib/types";

export const ESTADOS_CREDENCIAL = [
  "Emitido",
  "Canjeado",
  "Cancelado",
  "Vencido",
] as const;

export const EXPERIENCIAS = [
  "Combo Casco Histórico",
  "Tour Teleférico + Almuerzo",
  "Ruta del Cacao Premium",
] as const;

export const credencialesSeed: Credencial[] = [
  {
    id: "CRE-001",
    codigo: "CR-88421",
    visitante: "J. Pérez",
    experiencia: "Combo Casco Histórico",
    fechaHoraVisita: "2026-11-14T09:30",
    monto: 450,
    beneficiarios: 2,
    estado: "Emitido",
  },
  {
    id: "CRE-002",
    codigo: "CR-88417",
    visitante: "M. Gómez",
    experiencia: "Tour Teleférico + Almuerzo",
    fechaHoraVisita: "2026-11-13T14:00",
    monto: 900,
    beneficiarios: 1,
    estado: "Canjeado",
  },
  {
    id: "CRE-003",
    codigo: "CR-88390",
    visitante: "A. Rangel",
    experiencia: "Ruta del Cacao Premium",
    fechaHoraVisita: "2026-10-30T08:00",
    monto: 300,
    beneficiarios: 3,
    estado: "Vencido",
  },
  {
    id: "CRE-004",
    codigo: "CR-88385",
    visitante: "L. Torres",
    experiencia: "Combo Casco Histórico",
    fechaHoraVisita: "2026-11-20T10:15",
    monto: 450,
    beneficiarios: 1,
    estado: "Cancelado",
  },
  {
    id: "CRE-005",
    codigo: "CR-88377",
    visitante: "C. Núñez",
    experiencia: "Tour Teleférico + Almuerzo",
    fechaHoraVisita: "2026-11-21T15:45",
    monto: 900,
    beneficiarios: 4,
    estado: "Emitido",
  },
];
