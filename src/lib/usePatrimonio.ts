"use client";

import { useCallback, useEffect, useState } from "react";
import { apiGet, apiSend, describeApiError } from "@/lib/apiClient";
import type { PatrimonioDto, Recurso } from "@/server/patrimonio";

export type PatrimonioSource = "loading" | "db" | "error";
export type MutationResult = { ok: boolean; message?: string };

type Envelope<T> = { data: T };

const VACIO: PatrimonioDto = { eventos: [], puntos: [], hitos: [] };

/**
 * Eventos y puntos de anclaje contra la API real. Ambos listados dependen del
 * catálogo de hitos, así que todo se recarga junto después de cada mutación.
 */
export function usePatrimonio() {
  const [patrimonio, setPatrimonio] = useState<PatrimonioDto>(VACIO);
  const [source, setSource] = useState<PatrimonioSource>("loading");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    try {
      const { data } = await apiGet<Envelope<PatrimonioDto>>("/api/patrimonio");
      setPatrimonio(data);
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
      run(() => apiSend(`/api/patrimonio/${recurso}`, "POST", datos)),
    [run],
  );

  const actualizar = useCallback(
    (recurso: Recurso, id: string, datos: unknown) =>
      run(() =>
        apiSend(`/api/patrimonio/${recurso}/${encodeURIComponent(id)}`, "PUT", datos),
      ),
    [run],
  );

  const eliminar = useCallback(
    (recurso: Recurso, id: string) =>
      run(() => apiSend(`/api/patrimonio/${recurso}/${encodeURIComponent(id)}`, "DELETE")),
    [run],
  );

  return {
    ...patrimonio,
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
