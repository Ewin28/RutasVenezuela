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
import { Field, SelectInput, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { afluenciaSeed } from "@/lib/data/reportes";
import { downloadCsv } from "@/lib/csv";
import { formatNumber } from "@/lib/format";
import type { AfluenciaRow } from "@/lib/types";

export default function ReporteAfluenciaPage() {
  const [desde, setDesde] = useState("2026-10-01");
  const [hasta, setHasta] = useState("2026-10-31");
  const [ruta, setRuta] = useState("");

  const rows = afluenciaSeed.filter((row) => !ruta || row.ruta === ruta);

  const columns: Column<AfluenciaRow>[] = [
    { key: "ruta", header: "Ruta", value: (row) => row.ruta },
    {
      key: "visitantes",
      header: "Visitantes",
      value: (row) => row.visitantes,
      align: "right",
      cell: (row) => formatNumber(row.visitantes),
    },
    { key: "horarioPico", header: "Horario pico", value: (row) => row.horarioPico },
    {
      key: "variacion",
      header: "Variación vs. período anterior",
      value: (row) => row.variacion,
      align: "right",
      cell: (row) => (
        <span className={row.variacion >= 0 ? "text-emerald-700" : "text-rose-600"}>
          {row.variacion >= 0 ? "+" : ""}
          {row.variacion}%
        </span>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Reporte R-01: Afluencia por ruta"
        description="Volumen de visitantes por ruta, horarios pico y tendencia frente al período anterior."
      />

      <Card className="p-4">
        <Panel label="Filtros">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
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
            <Field label="Ruta">
              <SelectInput value={ruta} onChange={(event) => setRuta(event.target.value)}>
                <option value="">Todas las rutas</option>
                {afluenciaSeed.map((row) => (
                  <option key={row.id} value={row.ruta}>
                    {row.ruta}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <div className="flex items-end">
              <Button
                type="button"
                onClick={() =>
                  downloadCsv(
                    "r-01-afluencia-por-ruta.csv",
                    ["Ruta", "Visitantes", "Horario pico", "Variación %"],
                    rows.map((row) => [
                      row.ruta,
                      row.visitantes,
                      row.horarioPico,
                      row.variacion,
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
          <Panel label="Barras: visitantes por ruta (período seleccionado)">
            <div className="h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={rows}
                  margin={{ top: 8, right: 8, bottom: 8, left: -12 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="ruta"
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={{ stroke: "#e2e8f0" }}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      fontSize: 11,
                      border: "1px solid #e2e8f0",
                      borderRadius: 4,
                    }}
                    formatter={(value) => [formatNumber(Number(value)), "Visitantes"]}
                  />
                  <Bar dataKey="visitantes" fill="#1f2b3d" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>

        <div className="mt-4">
          <Panel label="Detalle">
            <DataTable
              rows={rows}
              rowKey={(row) => row.id}
              columns={columns}
              searchText={(row) => row.ruta}
              searchPlaceholder="Buscar ruta…"
              pageSize={8}
              hint={`Período consultado: ${desde} a ${hasta}. Las fechas delimitan el agregado en la consulta SQL.`}
            />
          </Panel>
        </div>
      </Card>
    </div>
  );
}
