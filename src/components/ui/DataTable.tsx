"use client";

import { useMemo, useState } from "react";
import { cx } from "@/lib/cx";
import { Hint } from "@/components/ui/Card";

export type Column<T> = {
  key: string;
  header: string;
  value: (row: T) => string | number;
  cell?: (row: T) => React.ReactNode;
  sortable?: boolean;
  align?: "left" | "center" | "right";
};

type DataTableProps<T> = {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  searchText: (row: T) => string;
  searchPlaceholder?: string;
  filters?: React.ReactNode;
  hint?: string;
  pageSize?: number;
  emptyLabel?: string;
};

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  searchText,
  searchPlaceholder = "Buscar…",
  filters,
  hint,
  pageSize = 10,
  emptyLabel = "Sin registros para mostrar.",
}: DataTableProps<T>) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc" } | null>(null);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((row) => searchText(row).toLowerCase().includes(needle));
  }, [query, rows, searchText]);

  const sorted = useMemo(() => {
    if (!sort) return filtered;
    const column = columns.find((c) => c.key === sort.key);
    if (!column) return filtered;
    const factor = sort.dir === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const left = column.value(a);
      const right = column.value(b);
      if (typeof left === "number" && typeof right === "number") {
        return (left - right) * factor;
      }
      return String(left).localeCompare(String(right), "es") * factor;
    });
  }, [columns, filtered, sort]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visible = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  function toggleSort(key: string) {
    setPage(1);
    setSort((current) => {
      if (!current || current.key !== key) return { key, dir: "asc" };
      if (current.dir === "asc") return { key, dir: "desc" };
      return null;
    });
  }

  function goTo(next: number) {
    setPage(Math.max(1, Math.min(pageCount, next)));
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          className="h-8 min-w-40 flex-1 rounded-sm border border-line-strong bg-surface px-2 text-[11.5px] text-ink outline-none placeholder:text-muted-soft focus:border-ink-soft"
        />
        {filters}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-[11.5px]">
          <thead>
            <tr className="bg-canvas">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cx(
                    "border-b border-line px-2 py-1.5 text-[9.5px] font-semibold uppercase tracking-[0.08em] text-muted",
                    column.align === "right" && "text-right",
                    column.align === "center" && "text-center",
                    (!column.align || column.align === "left") && "text-left",
                  )}
                >
                  {column.sortable === false ? (
                    column.header
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleSort(column.key)}
                      className="inline-flex items-center gap-1 uppercase tracking-[0.08em] hover:text-ink"
                    >
                      {column.header}
                      <span
                        aria-hidden
                        className={cx(
                          "text-[8px]",
                          sort?.key === column.key ? "text-ink" : "text-line-strong",
                        )}
                      >
                        {sort?.key === column.key ? (sort.dir === "asc" ? "▲" : "▼") : "▾"}
                      </span>
                    </button>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="border-b border-line px-2 py-6 text-center text-[11px] text-muted"
                >
                  {emptyLabel}
                </td>
              </tr>
            ) : (
              visible.map((row) => (
                <tr key={rowKey(row)} className="align-middle hover:bg-canvas/60">
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={cx(
                        "border-b border-line px-2 py-1.5 text-ink-soft",
                        column.align === "right" && "text-right",
                        column.align === "center" && "text-center",
                      )}
                    >
                      {column.cell ? column.cell(row) : column.value(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-muted">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => goTo(currentPage - 1)}
            disabled={currentPage === 1}
            aria-label="Página anterior"
            className="px-1 text-[11px] text-muted disabled:opacity-30"
          >
            ◀
          </button>
          {Array.from({ length: pageCount }, (_, index) => index + 1).map((number) => (
            <button
              key={number}
              type="button"
              onClick={() => goTo(number)}
              aria-current={number === currentPage ? "page" : undefined}
              className={cx(
                "min-w-4 px-1 text-[11px]",
                number === currentPage ? "font-semibold text-link" : "text-muted hover:text-ink",
              )}
            >
              {number}
            </button>
          ))}
          <button
            type="button"
            onClick={() => goTo(currentPage + 1)}
            disabled={currentPage === pageCount}
            aria-label="Página siguiente"
            className="px-1 text-[11px] text-muted disabled:opacity-30"
          >
            ▶
          </button>
        </div>
        <span>Ordenar por columna (clic en encabezado)</span>
        <span className="ml-auto text-[10px] text-muted-soft">
          {sorted.length} registro{sorted.length === 1 ? "" : "s"}
        </span>
      </div>

      {hint ? <Hint>{hint}</Hint> : null}
    </div>
  );
}
