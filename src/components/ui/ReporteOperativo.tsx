"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Panel } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { EstadoCarga } from "@/components/ui/EstadoCarga";
import { PageHeader } from "@/components/ui/PageHeader";
import { downloadCsv } from "@/lib/csv";
import { useApiData } from "@/lib/useApiData";

type Props<T> = {
  codigo: string;
  titulo: string;
  descripcion: string;
  consulta: URLSearchParams;
  filtros: ReactNode;
  columnas: Column<T>[];
  identificador: (fila: T) => string;
  buscar: (fila: T) => string;
  resumen?: (filas: T[]) => ReactNode;
};

// Los comentarios y nombres son texto capturado por usuarios. Una hoja de
// cálculo debe abrirlos como texto, incluso si empiezan con un signo de fórmula.
function textoCsv(valor: string | number) {
  return typeof valor === "string" && /^\s*[=+@-]|^[\t\r\n]/.test(valor) ? "'" + valor : valor;
}

export function ReporteOperativo<T>({
  codigo, titulo, descripcion, consulta, filtros, columnas, identificador, buscar, resumen,
}: Props<T>) {
  const { data, loading, error, reload } = useApiData<T[]>(`/api/reportes/${codigo}?${consulta}`, []);
  const filas = loading || error ? [] : data;

  return (
    <>
      <PageHeader title={`Reporte ${codigo.toUpperCase()}: ${titulo}`} description={descripcion} />
      <EstadoCarga cargando={loading} aviso="" error={error ?? ""} reintentar={error ? reload : undefined} />
      <Card className="p-4">
        <Panel label="Filtros">
          <div className="grid items-end gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {filtros}
            <div>
              <Button disabled={!filas.length} onClick={() => downloadCsv(
                `${codigo}.csv`, columnas.map(({ header }) => header),
                filas.map((fila) => columnas.map(({ value }) => textoCsv(value(fila)))),
              )}>Exportar CSV</Button>
            </div>
          </div>
        </Panel>
        {filas.length > 0 && resumen?.(filas)}
        <div className="mt-4">
          <Panel label="Detalle">
            <DataTable rows={filas} columns={columnas} rowKey={identificador} searchText={buscar}
              pageSize={8} emptyLabel={loading ? "Cargando…" : error ? "No se pudo cargar el reporte." : "Sin resultados para estos filtros."} />
          </Panel>
        </div>
      </Card>
    </>
  );
}
