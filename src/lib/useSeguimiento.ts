"use client";

import { useCallback, useEffect, useState } from "react";
import { apiGet, describeApiError } from "@/lib/apiClient";
import type { Actividad, CatalogosSeguimiento } from "@/lib/seguimiento";

export function useSeguimiento<T extends { id: number }>(url: string, incluirActividad = false) {
  const [filas, setFilas] = useState<T[]>([]);
  const [actividad, setActividad] = useState<Actividad[]>([]);
  const [catalogo, setCatalogo] = useState<CatalogosSeguimiento | null>(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");

  const cargar = useCallback(async () => {
    setCargando(true);
    setError("");
    try {
      const [registros, opciones, evidencia] = await Promise.all([
        apiGet<{ data: T[] }>(url),
        apiGet<{ data: CatalogosSeguimiento }>("/api/seguimiento/catalogos"),
        incluirActividad ? apiGet<{ data: Actividad[] }>("/api/actividad") : null,
      ]);
      setFilas(registros.data);
      setCatalogo(opciones.data);
      if (evidencia) setActividad(evidencia.data);
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setCargando(false);
    }
  }, [url, incluirActividad]);

  useEffect(() => { void cargar(); }, [cargar]);

  async function ejecutar(operacion: () => Promise<void>, mensaje: string) {
    setGuardando(true);
    setError("");
    setAviso("");
    try {
      await operacion();
      setAviso(mensaje);
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setGuardando(false);
    }
  }

  function actualizar(fila: T) {
    setFilas((actual) => [fila, ...actual.filter(({ id }) => id !== fila.id)]);
  }

  function quitar(id: number) {
    setFilas((actual) => actual.filter((fila) => fila.id !== id));
  }

  return {
    filas, actividad, setActividad, catalogo, cargando, bloqueado: !catalogo || cargando || guardando,
    error, aviso, cargar, ejecutar, actualizar, quitar,
  };
}
