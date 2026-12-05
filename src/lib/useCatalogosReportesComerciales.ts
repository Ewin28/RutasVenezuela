"use client";

import type { CatalogosReportesComerciales } from "@/lib/reportes-operativos";
import { useApiData } from "@/lib/useApiData";

const vacio: CatalogosReportesComerciales = { comercios: [], categorias: [] };

export function useCatalogosReportesComerciales() {
  return useApiData("/api/reportes/catalogos-comerciales", vacio);
}
