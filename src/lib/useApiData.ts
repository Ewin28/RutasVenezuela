"use client";

import { useCallback, useEffect, useState } from "react";
import { apiGet, describeApiError } from "@/lib/apiClient";

type Envelope<T> = { data: T };

/**
 * Carga un recurso de la API cada vez que cambia la ruta. Devuelve los datos,
 * el estado de carga, el error y una función para reintentar la consulta.
 */
export function useApiData<T>(path: string | null, initial: T) {
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(Boolean(path));
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!path) {
      setLoading(false);
      return;
    }

    let activo = true;
    setLoading(true);
    setError(null);

    apiGet<Envelope<T>>(path)
      .then(({ data: value }) => {
        if (!activo) return;
        setData(value);
        setLoading(false);
      })
      .catch((fallo) => {
        if (!activo) return;
        setError(describeApiError(fallo));
        setLoading(false);
      });

    return () => {
      activo = false;
    };
  }, [path, tick]);

  const reload = useCallback(() => setTick((valor) => valor + 1), []);

  return { data, loading, error, reload };
}
