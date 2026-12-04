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

function pageWindow(current: number, total: number): Array<number | "gap"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const pages = new Set<number>([1, total, current - 1, current, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((page) => pages.add(page));
  if (current >= total - 2) {
    [total - 3, total - 2, total - 1].forEach((page) => pages.add(page));
  }

  const sorted = [...pages]
    .filter((page) => page >= 1 && page <= total)
    .sort((left, right) => left - right);

  const window: Array<number | "gap"> = [];
  sorted.forEach((page, index) => {
    if (index > 0 && page - sorted[index - 1] > 1) window.push("gap");
    window.push(page);
  });
  return window;
}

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
  const start = sorted.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const end = Math.min(currentPage * pageSize, sorted.length);
  const visible = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const pages = pageWindow(currentPage, pageCount);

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
        <div className="relative min-w-44 flex-1">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.7}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-soft"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="h-9 w-full rounded-lg border border-line-strong bg-surface pl-9 pr-3 text-[12.5px] text-ink shadow-sm outline-none transition-colors placeholder:text-muted-soft focus:border-accent focus:ring-2 focus:ring-accent/15"
          />
        </div>
        {filters}
      </div>

      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full border-collapse text-[12.5px]">
          <thead>
            <tr className="bg-canvas/80">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cx(
                    "px-2 py-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted",
                    column.align === "right" && "text-right",
                    column.align === "center" && "text-center",
                    (!column.align || column.align === "left") && "text-left",
                    column.key === "acciones" &&
                      "sticky right-0 z-10 border-l border-line bg-canvas shadow-[-12px_0_16px_-16px_rgba(18,36,44,0.55)]",
                  )}
                >
                  {column.sortable === false ? (
                    column.header
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleSort(column.key)}
                      title={`Ordenar por ${column.header}`}
                      className="inline-flex items-center gap-1 uppercase tracking-[0.08em] transition-colors hover:text-ink"
                    >
                      {column.header}
                      <span
                        aria-hidden
                        className={cx(
                          "text-[8px]",
                          sort?.key === column.key ? "text-accent" : "text-line-strong",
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
          <tbody className="divide-y divide-line">
            {visible.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-2 py-10 text-center text-[12px] text-muted"
                >
                  {emptyLabel}
                </td>
              </tr>
            ) : (
              visible.map((row) => (
                <tr key={rowKey(row)} className="group align-middle transition-colors hover:bg-accent/[0.04]">
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={cx(
                        "px-2 py-2.5 text-ink-soft",
                        column.align === "right" && "text-right",
                        column.align === "center" && "text-center",
                        column.key === "acciones" &&
                          "sticky right-0 z-10 border-l border-line bg-surface shadow-[-12px_0_16px_-16px_rgba(18,36,44,0.4)] transition-colors group-hover:bg-canvas",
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

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <p className="text-[11px] text-muted">
          {sorted.length === 0
            ? "0 registros"
            : `Mostrando ${start}–${end} de ${sorted.length} registro${
                sorted.length === 1 ? "" : "s"
              }`}
        </p>

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => goTo(currentPage - 1)}
            disabled={currentPage === 1}
            aria-label="Página anterior"
            className="grid size-8 place-items-center rounded-lg border border-line bg-surface text-[15px] leading-none text-muted shadow-sm transition-colors hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            ‹
          </button>

          {pages.map((item, index) =>
            item === "gap" ? (
              <span
                key={`gap-${index}`}
                aria-hidden
                className="px-1 text-[11px] text-muted-soft"
              >
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => goTo(item)}
                aria-current={item === currentPage ? "page" : undefined}
                aria-label={`Página ${item}`}
                className={cx(
                  "grid size-8 place-items-center rounded-lg border text-[11.5px] transition-colors",
                  item === currentPage
                    ? "border-accent bg-accent font-semibold text-white shadow-sm"
                    : "border-transparent text-muted hover:bg-canvas hover:text-ink",
                )}
              >
                {item}
              </button>
            ),
          )}

          <button
            type="button"
            onClick={() => goTo(currentPage + 1)}
            disabled={currentPage === pageCount}
            aria-label="Página siguiente"
            className="grid size-8 place-items-center rounded-lg border border-line bg-surface text-[15px] leading-none text-muted shadow-sm transition-colors hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            ›
          </button>
        </div>
      </div>

      {hint ? <Hint>{hint}</Hint> : null}
    </div>
  );
}
