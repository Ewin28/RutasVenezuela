"use client";

import { useCallback, useEffect, useState } from "react";
import { apiGet, apiSend, describeApiError } from "@/lib/apiClient";
import { hitosSeed } from "@/lib/data/hitos";
import type { Hito } from "@/lib/types";
import type { HitoDto } from "@/server/hitos";

export type HitoSource = "loading" | "db" | "seed";

export type MutationResult = { ok: boolean; message?: string };

type Envelope<T> = { data: T };

function toHito(dto: HitoDto): Hito {
  return {
    id: dto.id,
    nombre: dto.nombreHito,
    parroquia: dto.nombreParroquia,
    municipio: dto.nombreMunicipio,
    nombreEstado: dto.nombreEstado,
    estado: dto.estadoOperativo,
    categorias: dto.categorias,
    calificacionPromedio: dto.calificacionPromedio,
    libreAcceso: dto.libreAcceso,
    latitud: dto.latitud,
    longitud: dto.longitud,
    elevacion: dto.elevacion ?? "",
    horarios: dto.horarios.map((horario, indice) => ({
      id: `HOR-${indice + 1}`,
      dia: horario.dia,
      apertura: horario.apertura,
      cierre: horario.cierre,
    })),
  };
}

function toPayload(hito: Hito) {
  return {
    nombreHito: hito.nombre,
    nombreParroquia: hito.parroquia,
    nombreMunicipio: hito.municipio,
    nombreEstado: hito.nombreEstado,
    estadoOperativo: hito.estado,
    libreAcceso: hito.libreAcceso,
    latitud: hito.latitud,
    longitud: hito.longitud,
    elevacion: hito.elevacion.trim() === "" ? null : hito.elevacion,
    categorias: hito.categorias,
    horarios: hito.horarios.map(({ dia, apertura, cierre }) => ({
      dia,
      apertura,
      cierre,
    })),
  };
}

/**
 * Datos de hitos contra la API real. Si la API no responde (sin PostgreSQL o
 * sin esquema aplicado) cae a los datos de ejemplo y deja `source = "seed"`,
 * que la pantalla usa para deshabilitar las escrituras y avisar por qué.
 */
export function useHitos() {
  const [rows, setRows] = useState<Hito[]>([]);
  const [source, setSource] = useState<HitoSource>("loading");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    try {
      const { data } = await apiGet<Envelope<HitoDto[]>>("/api/hitos");
      setRows(data.map(toHito));
      setSource("db");
      setError(null);
    } catch (err) {
      setRows(hitosSeed);
      setSource("seed");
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
    rows,
    source,
    error,
    busy,
    canWrite: source === "db" && !busy,
    reload,
    add: (hito: Hito) => run(() => apiSend("/api/hitos", "POST", toPayload(hito))),
    update: (hito: Hito) =>
      run(() => apiSend(`/api/hitos/${hito.id}`, "PUT", toPayload(hito))),
    remove: (id: string) =>
      run(() => apiSend(`/api/hitos/${id}`, "DELETE")),
  };
}
