"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Panel } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Field, SelectInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { incidenciasZonaSeed } from "@/lib/data/reportes";
import { downloadCsv } from "@/lib/csv";
import type { IncidenciaZonaRow } from "@/lib/types";

const heatTones: Record<number, string> = {
  0: "bg-canvas text-muted-soft",
  1: "bg-amber-100 text-amber-900",
  2: "bg-amber-200 text-amber-900",
  3: "bg-rose-200 text-rose-900",
};

function toneFor(activas: number) {
  return heatTones[Math.min(3, activas)] ?? heatTones[3];
}

export default function ReporteIncidenciasZonaPage() {
  const [severidad, setSeveridad] = useState("");
  const [estado, setEstado] = useState("");

  const rows = incidenciasZonaSeed.filter((row) => {
    if (severidad === "Crítico" && row.critico === 0) return false;
    if (severidad === "Medio" && row.medio === 0) return false;
    if (severidad === "Bajo" && row.bajo === 0) return false;
    if (estado === "Activas" && row.activas === 0) return false;
    if (estado === "Sin incidencias" && row.activas > 0) return false;
    return true;
  });

  const columns: Column<IncidenciaZonaRow>[] = [
    { key: "zona", header: "Zona", value: (row) => row.zona },
    {
      key: "activas",
      header: "Activas",
      value: (row) => row.activas,
      align: "right",
    },
    { key: "critico", header: "Crítico", value: (row) => row.critico, align: "right" },
    { key: "medio", header: "Medio", value: (row) => row.medio, align: "right" },
    { key: "bajo", header: "Bajo", value: (row) => row.bajo, align: "right" },
    {
      key: "tiempoPromedio",
      header: "Tiempo prom. resolución",
      value: (row) => row.tiempoPromedio,
      align: "right",
    },
  ];

  return (
    <div>
      <PageHeader
        title="Reporte R-02: Incidencias por zona"
        description="Consolidado de incidencias activas por zona geográfica, con severidad y tiempo promedio de resolución."
      />

      <Card className="p-4">
        <Panel label="Filtros">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Estado">
              <SelectInput
                value={estado}
                onChange={(event) => setEstado(event.target.value)}
              >
                <option value="">Todos</option>
                <option value="Activas">Con incidencias activas</option>
                <option value="Sin incidencias">Sin incidencias</option>
              </SelectInput>
            </Field>
            <Field label="Severidad">
              <SelectInput
                value={severidad}
                onChange={(event) => setSeveridad(event.target.value)}
              >
                <option value="">Todas</option>
                <option value="Crítico">Crítico</option>
                <option value="Medio">Medio</option>
                <option value="Bajo">Bajo</option>
              </SelectInput>
            </Field>
            <div className="flex items-end">
              <Button
                type="button"
                onClick={() =>
                  downloadCsv(
                    "r-02-incidencias-por-zona.csv",
                    ["Zona", "Activas", "Crítico", "Medio", "Bajo", "Tiempo promedio"],
                    rows.map((row) => [
                      row.zona,
                      row.activas,
                      row.critico,
                      row.medio,
                      row.bajo,
                      row.tiempoPromedio,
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
          <Panel label="Mapa de calor por zona geográfica + conteo de incidencias">
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {rows.map((row) => (
                <div
                  key={row.id}
                  className={`rounded-sm border border-line px-3 py-3 ${toneFor(row.activas)}`}
                >
                  <p className="text-[10.5px] font-medium leading-snug">{row.zona}</p>
                  <p className="mt-1 text-[20px] font-semibold leading-none">
                    {row.activas}
                  </p>
                  <p className="text-[9.5px] uppercase tracking-[0.1em] opacity-70">
                    activas
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2 text-[9.5px] text-muted">
              <span>Intensidad:</span>
              <span className="inline-flex items-center gap-1">
                <span className="size-3 rounded-sm border border-line bg-canvas" />0
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="size-3 rounded-sm bg-amber-100" />1
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="size-3 rounded-sm bg-amber-200" />2
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="size-3 rounded-sm bg-rose-200" />3+
              </span>
            </div>
          </Panel>
        </div>

        <div className="mt-4">
          <Panel label="Detalle">
            <DataTable
              rows={rows}
              rowKey={(row) => row.id}
              columns={columns}
              searchText={(row) => row.zona}
              searchPlaceholder="Buscar zona…"
              pageSize={8}
              hint="El tiempo promedio de resolución se calcula desde la detección hasta el cierre (R39, R40)."
            />
          </Panel>
        </div>
      </Card>
    </div>
  );
}
