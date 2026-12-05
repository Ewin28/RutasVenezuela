"use client";

import { useCallback, useEffect, useState } from "react";
import { apiGet, apiSend, describeApiError } from "@/lib/apiClient";
import type { CategoriaDto } from "@/server/categorias";

export type CategoriasSource = "loading" | "db" | "error";
export type MutationResult = { ok: boolean; message?: string };

type Envelope<T> = { data: T };

/** Categorías contra la API real: listado con conteo de hitos y rutas asociadas. */
export function useCategorias() {
  const [categorias, setCategorias] = useState<CategoriaDto[]>([]);
  const [source, setSource] = useState<CategoriasSource>("loading");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    try {
      const { data } = await apiGet<Envelope<CategoriaDto[]>>("/api/categorias");
      setCategorias(data);
      setSource("db");
      setError(null);
    } catch (err) {
      setSource("error");
      setError(describeApiError(err));
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const run = useCallback(
    async (work: () => Promise<unknown>): Promise<MutationResult> => {
      setBusy(true);
      try {
        await work();
        await reload();
        return { ok: true };
      } catch (err) {
        const message = describeApiError(err);
        setError(message);
        return { ok: false, message };
      } finally {
        setBusy(false);
      }
    },
    [reload],
  );

  return {
    categorias,
    source,
    error,
    busy,
    canWrite: source === "db" && !busy,
    reload,
    crear: useCallback(
      (datos: unknown) => run(() => apiSend("/api/categorias", "POST", datos)),
      [run],
    ),
    actualizar: useCallback(
      (nombre: string, datos: unknown) =>
        run(() =>
          apiSend(`/api/categorias/${encodeURIComponent(nombre)}`, "PUT", datos),
        ),
      [run],
    ),
    eliminar: useCallback(
      (nombre: string) =>
        run(() => apiSend(`/api/categorias/${encodeURIComponent(nombre)}`, "DELETE")),
      [run],
    ),
  };
}
