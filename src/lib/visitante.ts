/**
 * Helpers de presentación del portal de visitante. Viven fuera de `src/server`
 * para que los componentes cliente no arrastren el acceso a datos.
 */

export type TonoCategoria = {
  chip: string;
  portada: string;
  punto: string;
};

const TONOS: Record<string, TonoCategoria> = {
  Histórico: {
    chip: "border-amber-200 bg-amber-50 text-amber-800",
    portada: "from-amber-100 via-amber-50 to-white",
    punto: "bg-amber-500",
  },
  Natural: {
    chip: "border-emerald-200 bg-emerald-50 text-emerald-700",
    portada: "from-emerald-100 via-emerald-50 to-white",
    punto: "bg-emerald-500",
  },
  Cultural: {
    chip: "border-violet-200 bg-violet-50 text-violet-700",
    portada: "from-violet-100 via-violet-50 to-white",
    punto: "bg-violet-500",
  },
  Religioso: {
    chip: "border-sky-200 bg-sky-50 text-sky-700",
    portada: "from-sky-100 via-sky-50 to-white",
    punto: "bg-sky-500",
  },
  Museo: {
    chip: "border-cyan-200 bg-cyan-50 text-cyan-800",
    portada: "from-cyan-100 via-cyan-50 to-white",
    punto: "bg-cyan-600",
  },
  Arqueológico: {
    chip: "border-orange-200 bg-orange-50 text-orange-800",
    portada: "from-orange-100 via-orange-50 to-white",
    punto: "bg-orange-500",
  },
  Gastronómico: {
    chip: "border-rose-200 bg-rose-50 text-rose-700",
    portada: "from-rose-100 via-rose-50 to-white",
    punto: "bg-rose-500",
  },
};

const BASE: TonoCategoria = {
  chip: "border-line-strong bg-canvas/60 text-ink-soft",
  portada: "from-[#e7f1ed] via-[#f1f6f2] to-white",
  punto: "bg-accent",
};

export function tonoDe(categorias: string[] | undefined): TonoCategoria {
  for (const categoria of categorias ?? []) {
    const tono = TONOS[categoria];
    if (tono) return tono;
  }
  return BASE;
}

export const TONO_OPERATIVO: Record<string, string> = {
  disponible: "border-emerald-200 bg-emerald-50 text-emerald-700",
  "en restauración": "border-amber-200 bg-amber-50 text-amber-800",
  "clausurado temporalmente": "border-amber-200 bg-amber-50 text-amber-800",
  "cerrado permanentemente": "border-rose-200 bg-rose-50 text-rose-700",
};

/** 90 → "1 h 30 min". */
export function duracionLegible(minutos: number): string {
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  if (horas === 0) return `${resto} min`;
  if (resto === 0) return `${horas} h`;
  return `${horas} h ${resto} min`;
}

/** Minúsculas y sin acentos, para buscar de forma tolerante. */
export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function mapaUrl(consulta: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(consulta)}`;
}

/** Clave legible de una ruta para las URLs del portal: nombre~municipio~estado. */
export function claveRutaPublica(ruta: {
  nombre: string;
  municipio: string;
  estado: string;
}): string {
  return [ruta.nombre, ruta.municipio, ruta.estado]
    .map((parte) => encodeURIComponent(parte))
    .join("~");
}

export function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
