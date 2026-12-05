import type { OpcionRuta } from "@/lib/rutas";

export const ESTADOS_CREDENCIAL = ["Emitido", "Canjeado", "Cancelado", "Vencido"] as const;

export type ExperienciaDatos = {
  titulo: string;
  activacion: string;
  vencimiento: string;
  descripcion: string;
  precio: number;
  cupo: number;
  descuento: number;
  promo: string;
  comercio: string;
  guia: string;
  ruta: string;
  hitos: string[];
};

export type Experiencia = ExperienciaDatos & {
  id: number;
  nombreComercio: string;
  nombreRuta: string;
  vigente: boolean;
};

export type CredencialDatos = {
  codigo: string;
  visitante: string;
  hito: string;
  experiencia: number | null;
  visita: string;
  monto: number;
  beneficiarios: number;
};

export type Credencial = CredencialDatos & {
  nombreVisitante: string;
  nombreHito: string;
  tituloExperiencia: string | null;
  estado: (typeof ESTADOS_CREDENCIAL)[number];
  validador: string | null;
  canje: string | null;
};

export type CatalogosComerciales = {
  rutas: (OpcionRuta & { guias: string[]; hitos: string[] })[];
  hitos: OpcionRuta[];
  guias: OpcionRuta[];
  comercios: OpcionRuta[];
  visitantes: OpcionRuta[];
  validadores: OpcionRuta[];
  hoy: string;
};

export type ResultadoVerificacion = {
  estado: (typeof ESTADOS_CREDENCIAL)[number] | "Formato inválido" | "Firma inválida" | "No encontrada";
};
