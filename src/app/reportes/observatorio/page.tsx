"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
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
import { downloadCsv } from "@/lib/csv";
import { fechaHaceDias, fechaHoy } from "@/lib/fechas";
import { formatDate, formatNumber } from "@/lib/format";
import { useApiData } from "@/lib/useApiData";
import type { ObservatorioDto, ObservatorioSerie } from "@/server/observatorio";
import type { CatalogosReportesDto } from "@/server/reportes";

const catalogosVacios: CatalogosReportesDto = {
  estados: [],
  municipios: [],
  parroquias: [],
  categorias: [],
  zonasGuia: [],
  idiomas: [],
  especialidades: [],
};

function observatorioVacio(): ObservatorioDto {
  return {
    periodo: { desde: fechaHaceDias(29), hasta: fechaHoy() },
    resumen: {
      recorridos: 0,
      visitantes: 0,
      visitas: 0,
      evaluaciones: 0,
      incidenciasActivas: 0,
      calificacionPromedio: null,
    },
    serieDiaria: [],
    afluenciaPorZona: [],
    conservacion: [],
    demandaServicios: [],
  };
}

const tonoConservacion: Record<string, string> = {
  disponible: "#10b981",
  "en restauración": "#0ea5e9",
  "clausurado temporalmente": "#f59e0b",
  "cerrado permanentemente": "#5c7078",
};

export default function ObservatorioPage() {
  const [desde, setDesde] = useState(fechaHaceDias(29));
  const [hasta, setHasta] = useState(fechaHoy());
  const [estado, setEstado] = useState("");
  const [consulta, setConsulta] = useState({ desde: fechaHaceDias(29), hasta: fechaHoy(), estado: "" });

  const catalogos = useApiData<CatalogosReportesDto>("/api/reportes", catalogosVacios);

  const parametros = new URLSearchParams();
  if (consulta.desde) parametros.set("desde", consulta.desde);
  if (consulta.hasta) parametros.set("hasta", consulta.hasta);
  if (consulta.estado) parametros.set("estado", consulta.estado);
  const path = `/api/observatorio${parametros.size > 0 ? `?${parametros}` : ""}`;

  const { data, loading, error, reload } = useApiData<ObservatorioDto>(
    path,
    observatorioVacio(),
  );

  const columnas: Column<ObservatorioSerie>[] = [
    {
      key: "fecha",
      header: "Fecha",
      value: (row) => row.fecha,
      cell: (row) => formatDate(row.fecha),
    },
    {
      key: "recorridos",
      header: "Recorridos",
      value: (row) => row.recorridos,
      align: "right",
      cell: (row) => formatNumber(row.recorridos),
    },
    {
      key: "visitantes",
      header: "Visitantes",
      value: (row) => row.visitantes,
      align: "right",
      cell: (row) => formatNumber(row.visitantes),
    },
    {
      key: "visitas",
      header: "Visitas a hitos",
      value: (row) => row.visitas,
      align: "right",
      cell: (row) => formatNumber(row.visitas),
    },
    {
      key: "evaluaciones",
      header: "Evaluaciones",
      value: (row) => row.evaluaciones,
      align: "right",
      cell: (row) => formatNumber(row.evaluaciones),
    },
    {
      key: "incidencias",
      header: "Incidencias",
      value: (row) => row.incidencias,
      align: "right",
      cell: (row) => formatNumber(row.incidencias),
    },
  ];

  return (
    <div>
      <PageHeader
        title="VA-06: Observatorio de estadísticas"
        description="Agregados por período y zona de la afluencia, el estado de conservación de los hitos y la demanda de servicios, con series temporales y exportación."
      />

      <Card className="p-4">
        <Panel label="Filtros">
          <form
            className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5"
            onSubmit={(event) => {
              event.preventDefault();
              setConsulta({ desde, hasta, estado });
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
            <Field label="Zona (estado)">
              <SelectInput
                value={estado}
                onChange={(event) => setEstado(event.target.value)}
              >
                <option value="">Todas</option>
                {catalogos.data.estados.map((nombre) => (
                  <option key={nombre} value={nombre}>
                    {nombre}
                  </option>
                ))}
              </SelectInput>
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
                disabled={data.serieDiaria.length === 0}
                onClick={() =>
                  downloadCsv(
                    "va-06-observatorio.csv",
                    [
                      "Fecha",
                      "Recorridos",
                      "Visitantes",
                      "Visitas a hitos",
                      "Evaluaciones",
                      "Incidencias",
                    ],
                    data.serieDiaria.map((row) => [
                      row.fecha,
                      row.recorridos,
                      row.visitantes,
                      row.visitas,
                      row.evaluaciones,
                      row.incidencias,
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
            <p className="font-semibold">No se pudo consultar el observatorio</p>
            <p className="mt-1 font-mono text-[10.5px]">{error}</p>
          </div>
        ) : null}

        <p className="mt-3 text-[10px] text-muted">
          Período: {formatDate(data.periodo.desde)} – {formatDate(data.periodo.hasta)}
          {consulta.estado ? ` · Zona: ${consulta.estado}` : " · Todas las zonas"}
          {loading ? " · consultando…" : ""}
        </p>

        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
          <Panel label="Recorridos">
            <p className="text-[20px] font-semibold leading-none">
              {formatNumber(data.resumen.recorridos)}
            </p>
          </Panel>
          <Panel label="Visitantes">
            <p className="text-[20px] font-semibold leading-none">
              {formatNumber(data.resumen.visitantes)}
            </p>
          </Panel>
          <Panel label="Visitas a hitos">
            <p className="text-[20px] font-semibold leading-none">
              {formatNumber(data.resumen.visitas)}
            </p>
          </Panel>
          <Panel label="Evaluaciones">
            <p className="text-[20px] font-semibold leading-none">
              {formatNumber(data.resumen.evaluaciones)}
            </p>
          </Panel>
          <Panel label="Incid. activas">
            <p className="text-[20px] font-semibold leading-none">
              {formatNumber(data.resumen.incidenciasActivas)}
            </p>
          </Panel>
          <Panel label="Calificación prom.">
            <p className="text-[20px] font-semibold leading-none">
              {data.resumen.calificacionPromedio === null
                ? "—"
                : data.resumen.calificacionPromedio.toFixed(2)}
            </p>
          </Panel>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Panel label="Serie temporal: afluencia y evaluaciones por día">
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.serieDiaria} margin={{ top: 8, right: 8, bottom: 8, left: -12 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8e3" vertical={false} />
                  <XAxis
                    dataKey="fecha"
                    tick={{ fontSize: 9, fill: "#5c7078" }}
                    tickLine={false}
                    axisLine={{ stroke: "#e2e8e3" }}
                    tickFormatter={(valor) => String(valor).slice(5)}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 10, fill: "#5c7078" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{ fontSize: 11, border: "1px solid #e2e8e3", borderRadius: 8 }}
                    labelFormatter={(valor) => formatDate(String(valor))}
                  />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  <Line
                    isAnimationActive={false}
                    type="monotone"
                    dataKey="recorridos"
                    name="Recorridos"
                    stroke="#0e5f63"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    isAnimationActive={false}
                    type="monotone"
                    dataKey="visitas"
                    name="Visitas a hitos"
                    stroke="#0ea5e9"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    isAnimationActive={false}
                    type="monotone"
                    dataKey="evaluaciones"
                    name="Evaluaciones"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel label="Afluencia por zona">
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.afluenciaPorZona}
                  margin={{ top: 8, right: 8, bottom: 8, left: -12 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8e3" vertical={false} />
                  <XAxis
                    dataKey="zona"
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
                    contentStyle={{ fontSize: 11, border: "1px solid #e2e8e3", borderRadius: 8 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  <Bar isAnimationActive={false} maxBarSize={56} dataKey="recorridos" name="Recorridos" fill="#0e5f63" radius={[6, 6, 0, 0]} />
                  <Bar isAnimationActive={false} maxBarSize={56} dataKey="visitas" name="Visitas" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel label="Conservación de hitos por estado operativo">
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.conservacion}
                  margin={{ top: 8, right: 8, bottom: 8, left: -12 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8e3" vertical={false} />
                  <XAxis
                    dataKey="estadoOperativo"
                    tick={{ fontSize: 9, fill: "#5c7078" }}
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
                    contentStyle={{ fontSize: 11, border: "1px solid #e2e8e3", borderRadius: 8 }}
                  />
                  <Bar isAnimationActive={false} maxBarSize={56} dataKey="hitos" name="Hitos" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar
                    dataKey="incidenciasActivas"
                    name="Incidencias activas"
                    fill="#e11d48"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel label="Demanda de servicios">
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.demandaServicios}
                  layout="vertical"
                  margin={{ top: 8, right: 16, bottom: 8, left: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8e3" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 10, fill: "#5c7078" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    type="category"
                    dataKey="servicio"
                    width={120}
                    tick={{ fontSize: 9, fill: "#5c7078" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{ fontSize: 11, border: "1px solid #e2e8e3", borderRadius: 8 }}
                  />
                  <Bar isAnimationActive={false} maxBarSize={56} dataKey="total" name="Registros" fill="#6366f1" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>

        <div className="mt-4">
          <Panel label="Detalle diario">
            <DataTable
              rows={data.serieDiaria}
              rowKey={(row) => row.fecha}
              columns={columnas}
              searchText={(row) => row.fecha}
              searchPlaceholder="Buscar fecha (AAAA-MM-DD)…"
              pageSize={10}
              hint="Serie diaria del período: recorridos, visitantes distintos, visitas a hitos, evaluaciones e incidencias reportadas."
            />
          </Panel>
        </div>
      </Card>
    </div>
  );
}
