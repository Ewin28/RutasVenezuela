"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Panel } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Field, SelectInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { downloadCsv } from "@/lib/csv";
import { formatBs, formatNumber } from "@/lib/format";
import { useApiData } from "@/lib/useApiData";
import type { CatalogosReportesDto, GuiaCertificadoDto } from "@/server/reportes";

const catalogosVacios: CatalogosReportesDto = {
  estados: [],
  municipios: [],
  parroquias: [],
  categorias: [],
  zonasGuia: [],
  idiomas: [],
  especialidades: [],
};

export default function ReporteGuiasPage() {
  const [zona, setZona] = useState("");
  const [idioma, setIdioma] = useState("");
  const [especialidad, setEspecialidad] = useState("");

  const catalogos = useApiData<CatalogosReportesDto>("/api/reportes", catalogosVacios);

  const consulta = new URLSearchParams();
  if (zona) consulta.set("zona", zona);
  if (idioma) consulta.set("idioma", idioma);
  if (especialidad) consulta.set("especialidad", especialidad);
  const path = `/api/reportes/r-04${consulta.size > 0 ? `?${consulta}` : ""}`;

  const { data: rows, loading, error, reload } = useApiData<GuiaCertificadoDto[]>(path, []);

  const columns: Column<GuiaCertificadoDto>[] = [
    { key: "id", header: "Guía", value: (row) => row.idGuia },
    { key: "rtn", header: "RTN", value: (row) => row.rtn },
    { key: "licencia", header: "Licencia", value: (row) => row.licencia },
    { key: "acreditacion", header: "Acreditación", value: (row) => row.acreditacion },
    { key: "zona", header: "Zona asignada", value: (row) => row.zonaAsignada },
    {
      key: "tarifa",
      header: "Tarifa por hora",
      value: (row) => row.tarifaHora,
      align: "right",
      cell: (row) => formatBs(row.tarifaHora),
    },
    {
      key: "trayectoria",
      header: "Años de trayectoria",
      value: (row) => row.aniosTrayectoria,
      align: "right",
    },
    { key: "idiomas", header: "Idiomas", value: (row) => row.idiomas },
    { key: "especialidades", header: "Especialidades", value: (row) => row.especialidades },
    {
      key: "rutas",
      header: "Rutas asignadas",
      value: (row) => row.rutasAsignadas,
      align: "right",
      cell: (row) => formatNumber(row.rutasAsignadas),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Reporte R-04: Guías certificados"
        description="Listado de guías certificados filtrado por zona, idioma y especialidad, con sus rutas asignadas. Se calcula con la función reporte_guias_certificados de PostgreSQL."
      />

      <Card className="p-4">
        <Panel label="Filtros">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Zona asignada">
              <SelectInput value={zona} onChange={(event) => setZona(event.target.value)}>
                <option value="">Todas</option>
                {catalogos.data.zonasGuia.map((nombre) => (
                  <option key={nombre} value={nombre}>
                    {nombre}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Idioma">
              <SelectInput value={idioma} onChange={(event) => setIdioma(event.target.value)}>
                <option value="">Todos</option>
                {catalogos.data.idiomas.map((nombre) => (
                  <option key={nombre} value={nombre}>
                    {nombre}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Especialidad">
              <SelectInput
                value={especialidad}
                onChange={(event) => setEspecialidad(event.target.value)}
              >
                <option value="">Todas</option>
                {catalogos.data.especialidades.map((nombre) => (
                  <option key={nombre} value={nombre}>
                    {nombre}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <div className="flex items-end gap-2">
              <Button type="button" variant="secondary" onClick={reload}>
                Reintentar
              </Button>
              <Button
                type="button"
                disabled={rows.length === 0}
                onClick={() =>
                  downloadCsv(
                    "r-04-guias-certificados.csv",
                    [
                      "Guía",
                      "RTN",
                      "Licencia",
                      "Acreditación",
                      "Zona asignada",
                      "Tarifa por hora",
                      "Años de trayectoria",
                      "Idiomas",
                      "Especialidades",
                      "Rutas asignadas",
                    ],
                    rows.map((row) => [
                      row.idGuia,
                      row.rtn,
                      row.licencia,
                      row.acreditacion,
                      row.zonaAsignada,
                      row.tarifaHora,
                      row.aniosTrayectoria,
                      row.idiomas,
                      row.especialidades,
                      row.rutasAsignadas,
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
          <Panel label="Detalle">
            <DataTable
              rows={rows}
              rowKey={(row) => row.idGuia}
              columns={columns}
              searchText={(row) =>
                `${row.idGuia} ${row.acreditacion} ${row.zonaAsignada} ${row.idiomas} ${row.especialidades}`
              }
              searchPlaceholder="Buscar guía, zona, idioma o especialidad…"
              pageSize={8}
              hint={`${rows.length} guía(s) certificado(s)${
                loading ? " · consultando…" : ""
              }. Los filtros de idioma y especialidad buscan dentro de las listas del guía.`}
            />
          </Panel>
        </div>
      </Card>
    </div>
  );
}
