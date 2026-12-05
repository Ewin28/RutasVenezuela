export type ExperienciaReporte = {
  id: number; experiencia: string; comercio: string; ruta: string;
  inicio: string; fin: string; cupo: number; descuento: number; precio: number;
};

export type EvaluacionReporte = {
  id: (string | null)[]; tipo: string; elemento: string; zona: string;
  total: number; calificacion: number; seguridad: number; comentarios: string[];
};

export type ParadaReporte = {
  codigo: string; parada: string; modalidad: string; estado: string;
  via: string; estadoVia: string; latitud: number; longitud: number; elevacion: number | null;
};

export type ComercioReporte = {
  rif: string; comercio: string; categoria: string; aforo: number;
  horario: string; totalExperiencias: number; experiencias: string[];
};

export type CatalogosReportesComerciales = {
  comercios: { id: string; nombre: string }[];
  categorias: string[];
};
