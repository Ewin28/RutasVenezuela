"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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

  const ultimaCarga = useRef(0);

  const cargar = useCallback(async () => {
    const id = ++ultimaCarga.current;
    setCargando(true);
    setError("");
    try {
      const [lista, opciones, ofertas] = await Promise.all([
        apiGet<{ data: Fila[] }>(endpoint),
        apiGet<{ data: CatalogosComerciales }>("/api/comercial/catalogos"),
        incluirExperiencias ? apiGet<{ data: Experiencia[] }>("/api/experiencias") : null,
      ]);
      if (id !== ultimaCarga.current) return;
      setFilas(lista.data);
      setCatalogos(opciones.data);
      if (ofertas) setExperiencias(ofertas.data);
    } catch (err) {
      if (id === ultimaCarga.current) setError(describeApiError(err));
    } finally {
      if (id === ultimaCarga.current) setCargando(false);
    }
  }, [endpoint, incluirExperiencias]);

  useEffect(() => {
    void cargar();
    return () => { ultimaCarga.current += 1; };
  }, [cargar]);

  async function ejecutar(operacion: () => Promise<void>, mensaje: string) {
    setGuardando(true);
    setError("");
    setAviso("");
    try {
      await operacion();
      if (endpoint.includes("?")) await cargar();
      setAviso(mensaje);
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setGuardando(false);
    }
  }

  return { filas, setFilas, catalogos, experiencias, cargando, guardando, error, aviso, cargar, ejecutar };
}
