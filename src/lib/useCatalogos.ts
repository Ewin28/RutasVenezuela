"use client";

import { useEffect, useState } from "react";
import { apiGet } from "@/lib/apiClient";
import { catalogosFallback } from "@/lib/data/hitos";
import type { CatalogosDto } from "@/server/catalogos";

type Envelope<T> = { data: T };
export type CatalogosSource = "loading" | "db" | "fallback";

/**
 * Estados, municipios, parroquias y categorías para los selects del formulario.
 * La fuente real es la base; si no responde se usan los valores del documento
 * para que la pantalla siga siendo navegable.
 */
export function useCatalogos() {
  const [catalogos, setCatalogos] = useState<CatalogosDto>(catalogosFallback);
  const [source, setSource] = useState<CatalogosSource>("loading");

  useEffect(() => {
    let activo = true;
    apiGet<Envelope<CatalogosDto>>("/api/catalogos")
      .then(({ data }) => {
        if (!activo) return;
        setCatalogos(data);
        setSource("db");
      })
      .catch(() => {
        if (!activo) return;
        setCatalogos(catalogosFallback);
        setSource("fallback");
      });
    return () => {
      activo = false;
    };
  }, []);

  return { catalogos, source };
}
