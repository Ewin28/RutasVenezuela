export type EstadoHito =
  | "disponible"
  | "en restauración"
  | "clausurado temporalmente"
  | "cerrado permanentemente";

export type Horario = {
  id: string;
  dia: string;
  apertura: string;
  cierre: string;
};

export type Hito = {
  id: string;
  nombre: string;
  parroquia: string;
  municipio: string;
  nombreEstado: string;
  estado: EstadoHito;
  categorias: string[];
  /** null mientras no exista la tabla EVALUACION en el esquema. */
  calificacionPromedio: number | null;
  libreAcceso: boolean;
  latitud: string;
  longitud: string;
  elevacion: string;
  horarios: Horario[];
};

export type TipoRuta = "Fija" | "Dinámica";
export type Dificultad = "Baja" | "Media" | "Alta";

export type PuntoItinerario = {
  id: string;
  orden: number;
  nombre: string;
  clase: "Hito" | "Parada";
};

export type Ruta = {
  id: string;
  nombre: string;
  tipo: TipoRuta;
  duracionMin: number;
  mejorHorario: string;
  dificultad: Dificultad;
  guias: string[];
  itinerario: PuntoItinerario[];
};

export type Severidad = "Bajo" | "Medio" | "Crítico";
export type EstadoIncidencia = "Preliminar" | "Activa" | "Resuelta";

export type Incidencia = {
  id: string;
  numero: string;
  narrativa: string;
  elemento: string;
  severidad: Severidad;
  estado: EstadoIncidencia;
  detectada: string;
  fechaEstimada: string;
  prorroga: string;
  justificacion: string;
};

export type EstadoCredencial = "Emitido" | "Canjeado" | "Cancelado" | "Vencido";

export type Credencial = {
  id: string;
  codigo: string;
  visitante: string;
  experiencia: string;
  fechaHoraVisita: string;
  monto: number;
  beneficiarios: number;
  estado: EstadoCredencial;
};

export type Evaluacion = {
  id: string;
  codigo: string;
  visitante: string;
  elemento: string;
  calificacion: number;
  seguridad: number;
  opinion: string;
  verificado: boolean;
};

export type AfluenciaRow = {
  id: string;
  ruta: string;
  visitantes: number;
  horarioPico: string;
  variacion: number;
};

export type IncidenciaZonaRow = {
  id: string;
  zona: string;
  activas: number;
  critico: number;
  medio: number;
  bajo: number;
  tiempoPromedio: string;
};

export type ExperienciaVigenteRow = {
  id: string;
  experiencia: string;
  comercio: string;
  inicio: string;
  fin: string;
  cupoUsado: number;
  cupoTotal: number;
  descuento: number;
};
