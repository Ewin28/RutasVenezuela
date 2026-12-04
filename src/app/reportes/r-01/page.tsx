"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/Button";
import { Card, Panel } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Field, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { downloadCsv } from "@/lib/csv";
import { fechaHaceDias, fechaHoy } from "@/lib/fechas";
import { formatNumber } from "@/lib/format";
import { useApiData } from "@/lib/useApiData";
import type { AfluenciaRutaDto } from "@/server/reportes";

function rangoHora(hora: number | null) {
  if (hora === null) return "—";
  const inicio = String(hora).padStart(2, "0");
  const fin = String((hora + 1) % 24).padStart(2, "0");
  return `${inicio}:00–${fin}:00`;
}

export default function ReporteAfluenciaPage() {
  const [desde, setDesde] = useState(fechaHaceDias(29));
  const [hasta, setHasta] = useState(fechaHoy());
  const [periodo, setPeriodo] = useState({ desde: fechaHaceDias(29), hasta: fechaHoy() });

  const path = `/api/reportes/r-01?desde=${periodo.desde}&hasta=${periodo.hasta}`;
  const { data: rows, loading, error, reload } = useApiData<AfluenciaRutaDto[]>(path, []);

  const totalRecorridos = rows.reduce((total, row) => total + row.totalRecorridos, 0);
  const totalVisitantes = rows.reduce((total, row) => total + row.visitantes, 0);
  const totalCompletados = rows.reduce((total, row) => total + row.completados, 0);

  const columns: Column<AfluenciaRutaDto>[] = [
    { key: "ruta", header: "Ruta", value: (row) => row.nombreRuta },
    {
      key: "ubicacion",
      header: "Ubicación",
      value: (row) => `${row.municipioRuta}, ${row.estadoRuta}`,
    },
    {
      key: "recorridos",
      header: "Recorridos",
      value: (row) => row.totalRecorridos,
      align: "right",
      cell: (row) => formatNumber(row.totalRecorridos),
    },
    {
      key: "visitantes",
      header: "Visitantes",
      value: (row) => row.visitantes,
      align: "right",
      cell: (row) => formatNumber(row.visitantes),
    },
    {
      key: "completados",
      header: "Completados",
      value: (row) => row.completados,
      align: "right",
      cell: (row) => formatNumber(row.completados),
    },
    {
      key: "horaPico",
      header: "Hora pico",
      value: (row) => row.horaPico ?? -1,
      cell: (row) => rangoHora(row.horaPico),
    },
    {
      key: "promedioDiario",
      header: "Promedio diario",
      value: (row) => row.promedioDiario,
      align: "right",
      cell: (row) => row.promedioDiario.toFixed(2),
    },
    {
      key: "variacion",
      header: "Variación vs. período anterior",
      value: (row) => row.variacionPorcentual ?? 0,
      align: "right",
      cell: (row) =>
        row.variacionPorcentual === null ? (
          <span className="text-muted-soft" title="Sin recorridos en el período anterior">
            —
          </span>
        ) : (
          <span
            className={
              row.variacionPorcentual >= 0 ? "text-emerald-700" : "text-rose-600"
            }
          >
            {row.variacionPorcentual >= 0 ? "+" : ""}
            {row.variacionPorcentual.toFixed(2)}%
          </span>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Reporte R-01: Afluencia por ruta"
        description="Volumen de visitantes por ruta, horarios pico y tendencia frente al período anterior. Se calcula con la función reporte_afluencia_ruta de PostgreSQL."
      />

      <Card className="p-4">
        <Panel label="Filtros">
          <form
            className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4"
            onSubmit={(event) => {
              event.preventDefault();
              setPeriodo({ desde, hasta });
            }}
          >
            <Field label="Desde">
              <TextInput
                type="date"
                value={desde}
                onChange={(event) => setDesde(event.target.value)}
              />
            </Field>
            <Field label="Hasta">
              <TextInput
                type="date"
                value={hasta}
                onChange={(event) => setHasta(event.target.value)}
              />
            </Field>
            <div className="flex items-end gap-2">
              <Button type="submit">Consultar</Button>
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
                    "r-01-afluencia-por-ruta.csv",
                    [
                      "Ruta",
                      "Municipio",
                      "Estado",
                      "Recorridos",
                      "Visitantes",
                      "Completados",
                      "Hora pico",
                      "Recorridos en hora pico",
                      "Promedio diario",
                      "Variación %",
                    ],
                    rows.map((row) => [
                      row.nombreRuta,
                      row.municipioRuta,
                      row.estadoRuta,
                      row.totalRecorridos,
                      row.visitantes,
                      row.completados,
                      rangoHora(row.horaPico),
                      row.recorridosHoraPico ?? 0,
                      row.promedioDiario,
                      row.variacionPorcentual ?? "",
                    ]),
                  )
                }
              >
                Exportar CSV
              </Button>
            </div>
          </form>
        </Panel>

        {error ? (
          <div className="mt-4 rounded-md border border-rose-300 bg-rose-50 px-4 py-3 text-[11.5px] leading-relaxed text-rose-900">
            <p className="font-semibold">No se pudo consultar el reporte</p>
            <p className="mt-1 font-mono text-[10.5px]">{error}</p>
          </div>
        ) : null}

        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          <Panel label="Recorridos del período">
            <p className="text-[22px] font-semibold leading-none">
              {formatNumber(totalRecorridos)}
            </p>
          </Panel>
          <Panel label="Visitantes distintos">
            <p className="text-[22px] font-semibold leading-none">
              {formatNumber(totalVisitantes)}
            </p>
          </Panel>
          <Panel label="Recorridos completados">
            <p className="text-[22px] font-semibold leading-none">
              {formatNumber(totalCompletados)}
            </p>
          </Panel>
        </div>

        <div className="mt-4">
          <Panel label="Barras: visitantes por ruta (período seleccionado)">
            <div className="h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={rows}
                  margin={{ top: 8, right: 8, bottom: 8, left: -12 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8e3" vertical={false} />
                  <XAxis
                    dataKey="nombreRuta"
                    tick={{ fontSize: 10, fill: "#5c7078" }}
                    tickLine={false}
                    axisLine={{ stroke: "#e2e8e3" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 10, fill: "#5c7078" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      fontSize: 11,
                      border: "1px solid #e2e8e3",
                      borderRadius: 8,
                    }}
                    formatter={(value) => [formatNumber(Number(value)), "Visitantes"]}
                  />
                  <Bar isAnimationActive={false} maxBarSize={64} dataKey="visitantes" fill="#0e5f63" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>

        <div className="mt-4">
          <Panel label="Detalle">
            <DataTable
              rows={rows}
              rowKey={(row) => `${row.nombreRuta}~${row.municipioRuta}~${row.estadoRuta}`}
              columns={columns}
              searchText={(row) =>
                `${row.nombreRuta} ${row.municipioRuta} ${row.estadoRuta}`
              }
              searchPlaceholder="Buscar ruta, municipio o estado…"
              pageSize={8}
              hint={`Período consultado: ${periodo.desde} a ${periodo.hasta}${
                loading ? " · consultando…" : ""
              }. La variación compara contra el período anterior de igual duración.`}
            />
          </Panel>
        </div>
      </Card>
    </div>
  );
}
