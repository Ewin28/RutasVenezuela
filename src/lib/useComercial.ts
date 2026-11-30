"use client";

import { useCallback, useEffect, useState } from "react";
import { apiGet, describeApiError } from "@/lib/apiClient";
import type { CatalogosComerciales, Experiencia } from "@/lib/comercial";

export function useComercial<Fila>(endpoint: string, incluirExperiencias = false) {
  const [filas, setFilas] = useState<Fila[]>([]);
  const [catalogos, setCatalogos] = useState<CatalogosComerciales | null>(null);
  const [experiencias, setExperiencias] = useState<Experiencia[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");

  const cargar = useCallback(async () => {
    setCargando(true);
    setError("");
    try {
      const [lista, opciones, ofertas] = await Promise.all([
        apiGet<{ data: Fila[] }>(endpoint),
        apiGet<{ data: CatalogosComerciales }>("/api/comercial/catalogos"),
        incluirExperiencias ? apiGet<{ data: Experiencia[] }>("/api/experiencias") : null,
      ]);
      setFilas(lista.data);
      setCatalogos(opciones.data);
      if (ofertas) setExperiencias(ofertas.data);
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setCargando(false);
    }
  }, [endpoint, incluirExperiencias]);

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

  return { filas, setFilas, catalogos, experiencias, cargando, guardando, error, aviso, cargar, ejecutar };
}
