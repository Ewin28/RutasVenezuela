"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Panel } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Field, SelectInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { experienciasVigentesSeed } from "@/lib/data/reportes";
import { downloadCsv } from "@/lib/csv";
import { formatDate } from "@/lib/format";
import type { ExperienciaVigenteRow } from "@/lib/types";

function toTime(iso: string) {
  return new Date(`${iso}T00:00:00`).getTime();
}

export default function ReporteExperienciasPage() {
  const [comercio, setComercio] = useState("");

  const rows = experienciasVigentesSeed.filter(
    (row) => !comercio || row.comercio === comercio,
  );

  const min = Math.min(...rows.map((row) => toTime(row.inicio)), toTime("2026-10-01"));
  const max = Math.max(...rows.map((row) => toTime(row.fin)), toTime("2026-12-31"));
  const span = Math.max(1, max - min);

  const columns: Column<ExperienciaVigenteRow>[] = [
    { key: "experiencia", header: "Experiencia", value: (row) => row.experiencia },
    { key: "comercio", header: "Comercio", value: (row) => row.comercio },
    {
      key: "vigencia",
      header: "Vigencia",
      value: (row) => `${row.inicio} ${row.fin}`,
      cell: (row) => `${formatDate(row.inicio)} – ${formatDate(row.fin)}`,
    },
    {
      key: "cupo",
      header: "Cupo",
      value: (row) => row.cupoTotal - row.cupoUsado,
      cell: (row) => `${row.cupoUsado}/${row.cupoTotal}`,
    },
    {
      key: "descuento",
      header: "Descuento",
      value: (row) => row.descuento,
      align: "right",
      cell: (row) => `${row.descuento}%`,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Reporte R-05: Experiencias promocionales vigentes"
        description="Experiencias activas en un período, con fechas, cupos y descuentos para la planificación comercial."
      />

      <Card className="p-4">
        <Panel label="Filtros">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Comercio">
              <SelectInput
                value={comercio}
                onChange={(event) => setComercio(event.target.value)}
              >
                <option value="">Todos los comercios</option>
                {experienciasVigentesSeed.map((row) => (
                  <option key={row.id} value={row.comercio}>
                    {row.comercio}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <div className="flex items-end">
              <Button
                type="button"
                onClick={() =>
                  downloadCsv(
                    "r-05-experiencias-vigentes.csv",
                    ["Experiencia", "Comercio", "Inicio", "Fin", "Cupo usado", "Cupo total", "Descuento %"],
                    rows.map((row) => [
                      row.experiencia,
                      row.comercio,
                      row.inicio,
                      row.fin,
                      row.cupoUsado,
                      row.cupoTotal,
                      row.descuento,
                    ]),
                  )
                }
              >
                Exportar
              </Button>
            </div>
          </div>
        </Panel>

        <div className="mt-4">
          <Panel label="Línea de tiempo de vigencia por experiencia">
            <div className="space-y-2">
              {rows.map((row) => {
                const start = ((toTime(row.inicio) - min) / span) * 100;
                const width = Math.max(
                  4,
                  ((toTime(row.fin) - toTime(row.inicio)) / span) * 100,
                );
                return (
                  <div key={row.id} className="grid grid-cols-[minmax(0,180px)_1fr] items-center gap-3">
                    <p className="truncate text-[10.5px] text-ink-soft" title={row.experiencia}>
                      {row.experiencia}
                    </p>
                    <div className="relative h-4 rounded-sm bg-canvas">
                      <div
                        className="absolute top-0 h-4 rounded-sm bg-accent/80"
                        style={{ left: `${start}%`, width: `${width}%` }}
                        title={`${formatDate(row.inicio)} – ${formatDate(row.fin)}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-2 flex justify-between border-t border-line pt-1 text-[9.5px] text-muted">
              <span>{formatDate(new Date(min).toISOString().slice(0, 10))}</span>
              <span>{formatDate(new Date(max).toISOString().slice(0, 10))}</span>
            </div>
          </Panel>
        </div>

        <div className="mt-4">
          <Panel label="Detalle">
            <DataTable
              rows={rows}
              rowKey={(row) => row.id}
              columns={columns}
              searchText={(row) => `${row.experiencia} ${row.comercio}`}
              searchPlaceholder="Buscar experiencia o comercio…"
              pageSize={8}
              hint="Solo se listan experiencias vigentes: fecha_vencimiento > hoy y cupo disponible (R22, R23)."
            />
          </Panel>
        </div>
      </Card>
    </div>
  );
}
