export const TIPOS_RUTA = ["Fija", "Dinámica"] as const;
export const DIFICULTADES = ["Baja", "Media", "Alta"] as const;
export const MODOS_RUTA = [
  "a pie", "bicicleta", "transporte público", "vehículo adaptado", "vehículo particular",
] as const;

export type PuntoRuta = {
  clase: "Hito" | "Parada";
  id: string;
};

export type RutaDatos = {
  nombre: string;
  municipio: string;
  estado: string;
  tipo: (typeof TIPOS_RUTA)[number];
  duracionMin: number;
  mejorHorario: string;
  dificultad: (typeof DIFICULTADES)[number];
  creador: string;
  categorias: string[];
  vias: string[];
  guias: string[];
  preferencias: string[];
  itinerario: PuntoRuta[];
};

export type Ruta = Omit<RutaDatos, "itinerario"> & {
  id: string;
  itinerario: (PuntoRuta & { nombre: string })[];
};

export type OpcionRuta = { id: string; nombre: string };
export type CatalogosRuta = {
  estados: string[];
  municipios: { nombreEstado: string; nombreMunicipio: string }[];
  categorias: string[];
  hitos: OpcionRuta[];
  paradas: (OpcionRuta & { via: string })[];
  vias: (OpcionRuta & { modos: string[] })[];
  guias: OpcionRuta[];
  visitantes: OpcionRuta[];
};
