export type HitoRecorrido = {
  orden: number;
  hito: string;
  marcado: string | null;
  operador: string | null;
};

export type RecorridoGuiado = {
  visitante: string;
  ruta: string;
  inicio: string;
  cierre: string | null;
  minutos: number;
  cierreDesde: string;
  hitos: HitoRecorrido[];
};

export type EventoVisitante = {
  id: string;
  fecha: string;
  tipo: "Visita" | "Hito registrado" | "Inicio de recorrido" | "Recorrido cerrado" | "Evaluación";
  lugar: string;
  detalle: string | null;
};
