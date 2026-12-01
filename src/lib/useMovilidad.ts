"use client";

import { useCallback, useEffect, useState } from "react";
import { apiGet, apiSend, describeApiError } from "@/lib/apiClient";
import type { MovilidadDto, Recurso } from "@/server/movilidad";

export type MovilidadSource = "loading" | "db" | "error";
export type MutationResult = { ok: boolean; message?: string };

type Envelope<T> = { data: T };

const VACIO: MovilidadDto = { vias: [], paradas: [], hitos: [] };

/**
 * Vías y paradas contra la API real. Las paradas dependen de las vías, así que
 * ambos listados se recargan juntos después de cada mutación.
 */
export function useMovilidad() {
  const [movilidad, setMovilidad] = useState<MovilidadDto>(VACIO);
  const [source, setSource] = useState<MovilidadSource>("loading");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    try {
      const { data } = await apiGet<Envelope<MovilidadDto>>("/api/movilidad");
      setMovilidad(data);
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

  const crear = useCallback(
    (recurso: Recurso, datos: unknown) =>
      run(() => apiSend(`/api/movilidad/${recurso}`, "POST", datos)),
    [run],
  );

  const actualizar = useCallback(
    (recurso: Recurso, id: string, datos: unknown) =>
      run(() => apiSend(`/api/movilidad/${recurso}/${encodeURIComponent(id)}`, "PUT", datos)),
    [run],
  );

  const eliminar = useCallback(
    (recurso: Recurso, id: string) =>
      run(() => apiSend(`/api/movilidad/${recurso}/${encodeURIComponent(id)}`, "DELETE")),
    [run],
  );

  return {
    ...movilidad,
    source,
    error,
    busy,
    canWrite: source === "db" && !busy,
    reload,
    crear,
    actualizar,
    eliminar,
  };
}
