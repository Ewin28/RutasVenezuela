"use client";

import { useState } from "react";

export function useRows<T extends { id: string }>(initial: T[]) {
  const [rows, setRows] = useState<T[]>(initial);

  return {
    rows,
    add: (row: T) => setRows((current) => [row, ...current]),
    update: (row: T) =>
      setRows((current) => current.map((item) => (item.id === row.id ? row : item))),
    remove: (id: string) => setRows((current) => current.filter((item) => item.id !== id)),
    patch: (id: string, changes: Partial<T>) =>
      setRows((current) =>
        current.map((item) => (item.id === id ? { ...item, ...changes } : item)),
      ),
  };
}

export function useForm<T extends object>(initial: T) {
  const [values, setValues] = useState<T>(initial);

  return {
    values,
    setValues,
    set: <K extends keyof T>(key: K, value: T[K]) =>
      setValues((current) => ({ ...current, [key]: value })),
    reset: () => setValues(initial),
    load: (next: T) => setValues(next),
  };
}
