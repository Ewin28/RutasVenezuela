"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Panel } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Field, SelectInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { downloadCsv } from "@/lib/csv";
import { formatNumber } from "@/lib/format";
import { useApiData } from "@/lib/useApiData";
import type { CatalogosReportesDto, ConservacionHitoDto } from "@/server/reportes";

const catalogosVacios: CatalogosReportesDto = {
  estados: [],
  municipios: [],
  parroquias: [],
  categorias: [],
  zonasGuia: [],
  idiomas: [],
  especialidades: [],
};

const tonos: Record<string, string> = {
  "Óptimo": "bg-emerald-100 text-emerald-900",
  "En observación": "bg-amber-100 text-amber-900",
  "En restauración": "bg-sky-100 text-sky-900",
  Clausurado: "bg-orange-100 text-orange-900",
  "Crítico": "bg-rose-200 text-rose-900",
  "Fuera de servicio": "bg-slate-200 text-slate-900",
};

const ordenConservacion = [
  "Óptimo",
  "En observación",
  "En restauración",
  "Clausurado",
  "Crítico",
  "Fuera de servicio",
];

function ChipConservacion({ valor }: { valor: string }) {
  return (
    <span
      className={`inline-flex rounded-sm px-2 py-0.5 text-[10px] font-semibold ${
        tonos[valor] ?? "bg-canvas text-ink-soft"
      }`}
    >
      {valor}
    </span>
  );
}

export default function ReporteConservacionPage() {
  const [estado, setEstado] = useState("");
  const [parroquia, setParroquia] = useState("");

  const catalogos = useApiData<CatalogosReportesDto>("/api/reportes", catalogosVacios);

  const consulta = new URLSearchParams();
  if (estado) consulta.set("estado", estado);
  if (parroquia) consulta.set("parroquia", parroquia);
  const path = `/api/reportes/r-03${consulta.size > 0 ? `?${consulta}` : ""}`;

  const { data: rows, loading, error, reload } = useApiData<ConservacionHitoDto[]>(path, []);

  const parroquias = catalogos.data.parroquias.filter(
    (item) => !estado || item.nombreEstado === estado,
  );

  const resumen = useMemo(() => {
    const conteo = new Map<string, number>();
    for (const row of rows) {
      conteo.set(row.estadoConservacion, (conteo.get(row.estadoConservacion) ?? 0) + 1);
    }
    return ordenConservacion
      .filter((clave) => conteo.has(clave))
      .map((clave) => ({ clave, total: conteo.get(clave) ?? 0 }));
  }, [rows]);

  const columns: Column<ConservacionHitoDto>[] = [
    { key: "hito", header: "Hito", value: (row) => row.nombreHito },
    { key: "parroquia", header: "Parroquia", value: (row) => row.nombreParroquia },
    { key: "municipio", header: "Municipio", value: (row) => row.nombreMunicipio },
    { key: "estado", header: "Estado", value: (row) => row.nombreEstado },
    {
      key: "estadoOperativo",
      header: "Estado operativo",
      value: (row) => row.estadoOperativo,
    },
    {
      key: "conservacion",
      header: "Conservación",
      value: (row) => row.estadoConservacion,
      cell: (row) => <ChipConservacion valor={row.estadoConservacion} />,
    },
    {
      key: "calificacion",
      header: "Calificación",
      value: (row) => row.calificacionPromedio ?? -1,
      align: "right",
      cell: (row) =>
        row.calificacionPromedio === null ? (
          <span className="text-muted-soft" title="Sin evaluaciones registradas">
            —
          </span>
        ) : (
          row.calificacionPromedio.toFixed(2)
        ),
    },
    {
      key: "visitas",
      header: "Visitas",
      value: (row) => row.totalVisitas,
      align: "right",
      cell: (row) => formatNumber(row.totalVisitas),
    },
    {
      key: "evaluaciones",
      header: "Evaluaciones",
      value: (row) => row.totalEvaluaciones,
      align: "right",
      cell: (row) => formatNumber(row.totalEvaluaciones),
    },
    {
      key: "activas",
      header: "Incid. activas",
      value: (row) => row.incidenciasActivas,
      align: "right",
    },
    {
      key: "criticas",
      header: "Incid. críticas",
      value: (row) => row.incidenciasCriticas,
      align: "right",
    },
    {
      key: "ultima",
      header: "Última incidencia",
      value: (row) => row.ultimaIncidencia ?? "",
      cell: (row) =>
        row.ultimaIncidencia ?? <span className="text-muted-soft">—</span>,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Reporte R-03: Estado de conservación de hitos"
        description="Inventario del estado operativo de los hitos con sus visitas, evaluaciones e incidencias asociadas. Se calcula con la función reporte_conservacion_hitos de PostgreSQL."
      />

      <Card className="p-4">
        <Panel label="Filtros">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Estado">
              <SelectInput
                value={estado}
                onChange={(event) => {
                  setEstado(event.target.value);
                  setParroquia("");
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
            <Field label="Parroquia">
              <SelectInput
                value={parroquia}
                onChange={(event) => {
                  const nombre = event.target.value;
                  setParroquia(nombre);
                  if (!estado && nombre) {
                    const registro = catalogos.data.parroquias.find(
                      (item) => item.nombreParroquia === nombre,
                    );
                    if (registro) setEstado(registro.nombreEstado);
                  }
                }}
              >
                <option value="">Todas</option>
                {parroquias.map((item) => (
                  <option
                    key={`${item.nombreEstado}-${item.nombreMunicipio}-${item.nombreParroquia}`}
                    value={item.nombreParroquia}
                  >
                    {item.nombreParroquia}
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
                    "r-03-conservacion-hitos.csv",
                    [
                      "Hito",
                      "Parroquia",
                      "Municipio",
                      "Estado",
                      "Estado operativo",
                      "Conservación",
                      "Calificación promedio",
                      "Visitas",
                      "Evaluaciones",
                      "Incidencias activas",
                      "Incidencias críticas",
                      "Última incidencia",
                    ],
                    rows.map((row) => [
                      row.nombreHito,
                      row.nombreParroquia,
                      row.nombreMunicipio,
                      row.nombreEstado,
                      row.estadoOperativo,
                      row.estadoConservacion,
                      row.calificacionPromedio ?? "",
                      row.totalVisitas,
                      row.totalEvaluaciones,
                      row.incidenciasActivas,
                      row.incidenciasCriticas,
                      row.ultimaIncidencia ?? "",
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
          <Panel label="Clasificación de conservación">
            {resumen.length === 0 ? (
              <p className="text-[11.5px] text-muted">
                {loading ? "Consultando…" : "Sin hitos para los filtros elegidos."}
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {resumen.map((item) => (
                  <div
                    key={item.clave}
                    className="flex items-center gap-2 rounded-sm border border-line px-3 py-2"
                  >
                    <ChipConservacion valor={item.clave} />
                    <span className="text-[18px] font-semibold leading-none">
                      {item.total}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <p className="mt-2 text-[9.5px] text-muted">
              Clasificación: cerrado permanentemente → Fuera de servicio; incidencia crítica
              activa → Crítico; en restauración → En restauración; clausurado temporalmente →
              Clausurado; otra incidencia activa → En observación; resto → Óptimo.
            </p>
          </Panel>
        </div>

        <div className="mt-4">
          <Panel label="Detalle">
            <DataTable
              rows={rows}
              rowKey={(row) =>
                `${row.nombreHito}~${row.nombreParroquia}~${row.nombreMunicipio}~${row.nombreEstado}`
              }
              columns={columns}
              searchText={(row) =>
                `${row.nombreHito} ${row.nombreParroquia} ${row.nombreMunicipio} ${row.nombreEstado} ${row.estadoOperativo} ${row.estadoConservacion}`
              }
              searchPlaceholder="Buscar hito, parroquia o clasificación…"
              pageSize={8}
              hint={`${rows.length} hito(s) en el inventario${
                loading ? " · consultando…" : ""
              }. La calificación promedio la mantiene el trigger de evaluaciones (R06).`}
            />
          </Panel>
        </div>
      </Card>
    </div>
  );
}
