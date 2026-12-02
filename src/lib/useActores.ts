"use client";

import { useCallback, useEffect, useState } from "react";
import { apiGet, apiSend, describeApiError } from "@/lib/apiClient";
import type { Recurso } from "@/lib/actores-constantes";
import type { ActoresDto } from "@/server/actores";

export type ActoresSource = "loading" | "db" | "error";
export type MutationResult = { ok: boolean; message?: string };

type Envelope<T> = { data: T };

const VACIO: ActoresDto = {
  visitantes: [],
  guias: [],
  comercios: [],
  instituciones: [],
  validadores: [],
  usuarios: [],
  catalogos: { comercios: [], guias: [], visitantes: [], instituciones: [] },
};

/**
 * Actores contra la API real. Los seis listados y los catálogos de referencia se
 * recargan juntos después de cada mutación, porque un alta de comercio cambia
 * las opciones que ofrecen validadores y usuarios.
 */
export function useActores() {
  const [actores, setActores] = useState<ActoresDto>(VACIO);
  const [source, setSource] = useState<ActoresSource>("loading");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    try {
      const { data } = await apiGet<Envelope<ActoresDto>>("/api/actores");
      setActores(data);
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
      run(() => apiSend(`/api/actores/${recurso}`, "POST", datos)),
    [run],
  );

  const actualizar = useCallback(
    (recurso: Recurso, id: string, datos: unknown) =>
      run(() => apiSend(`/api/actores/${recurso}/${encodeURIComponent(id)}`, "PUT", datos)),
    [run],
  );

  const eliminar = useCallback(
    (recurso: Recurso, id: string) =>
      run(() => apiSend(`/api/actores/${recurso}/${encodeURIComponent(id)}`, "DELETE")),
    [run],
  );

  return {
    ...actores,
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
