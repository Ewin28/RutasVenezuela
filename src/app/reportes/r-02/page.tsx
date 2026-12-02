"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Panel } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Field, SelectInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { downloadCsv } from "@/lib/csv";
import { useApiData } from "@/lib/useApiData";
import type { CatalogosReportesDto, IncidenciaZonaDto } from "@/server/reportes";

const catalogosVacios: CatalogosReportesDto = {
  estados: [],
  municipios: [],
  parroquias: [],
  categorias: [],
  zonasGuia: [],
  idiomas: [],
  especialidades: [],
};

const heatTones: Record<number, string> = {
  0: "bg-canvas text-muted-soft",
  1: "bg-amber-100 text-amber-900",
  2: "bg-amber-200 text-amber-900",
  3: "bg-rose-200 text-rose-900",
};

function toneFor(activas: number) {
  return heatTones[Math.min(3, activas)] ?? heatTones[3];
}

type ZonaResumen = {
  id: string;
  zona: string;
  activas: number;
  critico: number;
  medio: number;
  bajo: number;
  promedio: number | null;
};

export default function ReporteIncidenciasZonaPage() {
  const [estado, setEstado] = useState("");
  const [municipio, setMunicipio] = useState("");

  const catalogos = useApiData<CatalogosReportesDto>("/api/reportes", catalogosVacios);
  const consulta = new URLSearchParams();
  if (estado) consulta.set("estado", estado);
  if (municipio) consulta.set("municipio", municipio);
  const path = `/api/reportes/r-02${consulta.size > 0 ? `?${consulta}` : ""}`;

  const { data: rows, loading, error, reload } = useApiData<IncidenciaZonaDto[]>(path, []);

  const zonas = useMemo(() => {
    const mapa = new Map<string, ZonaResumen>();
    for (const row of rows) {
      const actual = mapa.get(row.zona) ?? {
        id: row.zona,
        zona: row.zona,
        activas: 0,
        critico: 0,
        medio: 0,
        bajo: 0,
        promedio: row.promedioResolucionHoras,
      };
      actual.activas += row.incidenciasActivas;
      if (row.severidad === "Crítico") actual.critico += row.incidenciasActivas;
      if (row.severidad === "Medio") actual.medio += row.incidenciasActivas;
      if (row.severidad === "Bajo") actual.bajo += row.incidenciasActivas;
      actual.promedio = actual.promedio ?? row.promedioResolucionHoras;
      mapa.set(row.zona, actual);
    }
    return [...mapa.values()].sort((a, b) => b.activas - a.activas || a.zona.localeCompare(b.zona));
  }, [rows]);

  const municipios = catalogos.data.municipios.filter(
    (item) => !estado || item.nombreEstado === estado,
  );

  const columns: Column<IncidenciaZonaDto>[] = [
    { key: "zona", header: "Zona", value: (row) => row.zona },
    { key: "estado", header: "Estado", value: (row) => row.nombreEstado },
    { key: "municipio", header: "Municipio", value: (row) => row.nombreMunicipio },
    {
      key: "severidad",
      header: "Severidad",
      value: (row) => row.severidad,
    },
    {
      key: "activas",
      header: "Activas",
      value: (row) => row.incidenciasActivas,
      align: "right",
    },
    {
      key: "elementos",
      header: "Elementos afectados",
      value: (row) => row.elementosAfectados,
    },
    {
      key: "totalZona",
      header: "Total zona",
      value: (row) => row.totalZona,
      align: "right",
    },
    {
      key: "promedio",
      header: "Prom. resolución (h)",
      value: (row) => row.promedioResolucionHoras ?? -1,
      align: "right",
      cell: (row) =>
        row.promedioResolucionHoras === null ? (
          <span className="text-muted-soft" title="Sin incidencias resueltas en la zona">
            —
          </span>
        ) : (
          row.promedioResolucionHoras.toFixed(2)
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Reporte R-02: Incidencias por zona"
        description="Consolidado de incidencias activas por zona geográfica, con severidad, elementos afectados y tiempo promedio de resolución. Se calcula con la función reporte_incidencias_zona de PostgreSQL."
      />

      <Card className="p-4">
        <Panel label="Filtros">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Estado">
              <SelectInput
                value={estado}
                onChange={(event) => {
                  setEstado(event.target.value);
                  setMunicipio("");
                }}
              >
                <option value="">Todos</option>
                {catalogos.data.estados.map((nombre) => (
                  <option key={nombre} value={nombre}>
                    {nombre}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Municipio">
              <SelectInput
                value={municipio}
                onChange={(event) => setMunicipio(event.target.value)}
              >
                <option value="">Todos</option>
                {municipios.map((item) => (
                  <option
                    key={`${item.nombreEstado}-${item.nombreMunicipio}`}
                    value={item.nombreMunicipio}
                  >
                    {item.nombreMunicipio}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <div className="flex items-end">
              <Button type="button" variant="secondary" onClick={reload}>
                Reintentar
              </Button>
            </div>
            <div className="flex items-end">
              <Button
                type="button"
                disabled={rows.length === 0}
                onClick={() =>
                  downloadCsv(
                    "r-02-incidencias-por-zona.csv",
                    [
                      "Zona",
                      "Estado",
                      "Municipio",
                      "Parroquia",
                      "Severidad",
                      "Incidencias activas",
                      "Elementos afectados",
                      "Total zona",
                      "Promedio resolución (h)",
                    ],
                    rows.map((row) => [
                      row.zona,
                      row.nombreEstado,
                      row.nombreMunicipio,
                      row.nombreParroquia ?? "",
                      row.severidad,
                      row.incidenciasActivas,
                      row.elementosAfectados,
                      row.totalZona,
                      row.promedioResolucionHoras ?? "",
                    ]),
                  )
                }
              >
                Exportar CSV
              </Button>
            </div>
          </div>
        </Panel>

        {error ? (
          <div className="mt-4 rounded-md border border-rose-300 bg-rose-50 px-4 py-3 text-[11.5px] leading-relaxed text-rose-900">
            <p className="font-semibold">No se pudo consultar el reporte</p>
            <p className="mt-1 font-mono text-[10.5px]">{error}</p>
          </div>
        ) : null}

        <div className="mt-4">
          <Panel label="Mapa de calor por zona geográfica + conteo de incidencias activas">
            {zonas.length === 0 ? (
              <p className="text-[11.5px] text-muted">
                {loading ? "Consultando…" : "Sin incidencias activas para los filtros elegidos."}
              </p>
            ) : (
              <>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {zonas.map((zona) => (
                    <div
                      key={zona.id}
                      className={`rounded-sm border border-line px-3 py-3 ${toneFor(zona.activas)}`}
                    >
                      <p className="text-[10.5px] font-medium leading-snug">{zona.zona}</p>
                      <p className="mt-1 text-[20px] font-semibold leading-none">
                        {zona.activas}
                      </p>
                      <p className="text-[9.5px] uppercase tracking-[0.1em] opacity-70">
                        activas
                      </p>
                      <p className="mt-1 text-[9.5px] opacity-80">
                        Crítico {zona.critico} · Medio {zona.medio} · Bajo {zona.bajo}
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
              </>
            )}
          </Panel>
        </div>

        <div className="mt-4">
          <Panel label="Detalle por zona y severidad">
            <DataTable
              rows={rows}
              rowKey={(row) => `${row.zona}~${row.severidad}`}
              columns={columns}
              searchText={(row) =>
                `${row.zona} ${row.nombreEstado} ${row.nombreMunicipio} ${row.severidad} ${row.elementosAfectados}`
              }
              searchPlaceholder="Buscar zona, severidad o elemento…"
              pageSize={8}
              hint={`Zona de un hito: parroquia, municipio y estado. Zona de una vía: la vía. El promedio usa las incidencias resueltas de la zona.${
                loading ? " Consultando…" : ""
              }`}
            />
          </Panel>
        </div>
      </Card>
    </div>
  );
}
