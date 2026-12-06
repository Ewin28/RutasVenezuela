import type { OpcionRuta } from "@/lib/rutas";

export const SEVERIDADES = ["Bajo", "Medio", "Crítico"] as const;
export const ESTADOS_INCIDENCIA = ["Preliminar", "Activa", "Resuelta"] as const;
export type Severidad = (typeof SEVERIDADES)[number];
export type AccionIncidencia = "confirmar" | "prorrogar" | "cerrar";

export type IncidenciaDatos = {
  reportante: string;
  clase: "Hito" | "Vía";
  objetivo: string;
  narrativa: string;
  severidad: Severidad;
  detectada: string;
  estimada: string;
};

export type Incidencia = IncidenciaDatos & {
  id: number;
  elemento: string;
  estado: (typeof ESTADOS_INCIDENCIA)[number];
  activa: boolean;
  prorroga: string | null;
  justificacion: string | null;
  confirma: string | null;
  fechaConfirmacion: string | null;
  cierra: string | null;
  fechaCierre: string | null;
};

export type EvaluacionDatos = {
  visitante: string;
  clase: "Ruta" | "Hito";
  objetivo: string;
  calificacion: number;
  seguridad: number;
  opinion: string;
};

export type DestinoEvaluable = {
  clase: "Ruta" | "Hito";
  id: string;
  nombre: string;
};

export type Evaluacion = EvaluacionDatos & {
  id: number;
  nombreVisitante: string;
  elemento: string;
  emitida: string;
  verificado: boolean;
};

export type Actividad = {
  visitante: string;
  clase: "Recorrido" | "Visita";
  objetivo: string;
  nombreVisitante: string;
  elemento: string;
  momento: string;
  completado: string | null;
};

export type CatalogosSeguimiento = {
  reportantes: OpcionRuta[];
  instituciones: OpcionRuta[];
  visitantes: OpcionRuta[];
  hitos: OpcionRuta[];
  vias: OpcionRuta[];
  rutas: OpcionRuta[];
  ahora: string;
};
