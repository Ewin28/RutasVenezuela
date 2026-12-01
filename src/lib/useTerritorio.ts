"use client";

import { useCallback, useEffect, useState } from "react";
import { apiGet, apiSend, describeApiError } from "@/lib/apiClient";
import type {
  Nivel,
  TerritorioDto,
  TerritorioRegistro,
} from "@/server/territorio";

export type TerritorioSource = "loading" | "db" | "error";
export type MutationResult = { ok: boolean; message?: string };

type Envelope<T> = { data: T };

const VACIO: TerritorioDto = { estados: [], municipios: [], parroquias: [] };

/**
 * Estado, municipios y parroquias contra la API real. A diferencia de hitos,
 * territorio no cae a datos de ejemplo: si la base no responde se muestra el
 * error y se deshabilitan las escrituras, porque son catálogos de los que
 * dependen las demás pantallas.
 */
export function useTerritorio() {
  const [territorio, setTerritorio] = useState<TerritorioDto>(VACIO);
  const [source, setSource] = useState<TerritorioSource>("loading");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    try {
      const { data } = await apiGet<Envelope<TerritorioDto>>("/api/territorio");
      setTerritorio(data);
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
    (nivel: Nivel, datos: unknown) =>
      run(() => apiSend<TerritorioRegistro>(`/api/territorio/${nivel}`, "POST", datos)),
    [run],
  );

  const actualizar = useCallback(
    (nivel: Nivel, id: string, datos: unknown) =>
      run(() =>
        apiSend<TerritorioRegistro>(`/api/territorio/${nivel}/${id}`, "PUT", datos),
      ),
    [run],
  );

  const eliminar = useCallback(
    (nivel: Nivel, id: string) =>
      run(() => apiSend(`/api/territorio/${nivel}/${id}`, "DELETE")),
    [run],
  );

  return {
    ...territorio,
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
