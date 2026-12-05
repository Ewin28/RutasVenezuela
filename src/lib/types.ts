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
  /** null para hitos sin evaluaciones. */
  calificacionPromedio: number | null;
  libreAcceso: boolean;
  latitud: string;
  longitud: string;
  elevacion: string;
  horarios: Horario[];
};
