"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Panel } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Field, SelectInput, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { DIAS_SEMANA, capitalizarDia } from "@/lib/hitos-constantes";
import { formatNumber } from "@/lib/format";
import { useApiData } from "@/lib/useApiData";
import type { BusquedaDto, BusquedaHitoDto, BusquedaRutaDto } from "@/server/busqueda";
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

const estadosOperativos = [
  "disponible",
  "en restauración",
  "clausurado temporalmente",
  "cerrado permanentemente",
] as const;

type Filtros = {
  q: string;
  categoria: string;
  estado: string;
  dia: string;
  hora: string;
  lat: string;
  lon: string;
  radio: string;
};

const filtrosVacios: Filtros = {
  q: "",
  categoria: "",
  estado: "",
  dia: "",
  hora: "",
  lat: "",
  lon: "",
  radio: "",
};

function construirPath(filtros: Filtros): string {
  const params = new URLSearchParams();
  if (filtros.q.trim()) params.set("q", filtros.q.trim());
  if (filtros.categoria) params.set("categoria", filtros.categoria);
  if (filtros.estado) params.set("estado", filtros.estado);
  if (filtros.dia) params.set("dia", filtros.dia);
  if (filtros.hora) params.set("hora", filtros.hora);
  if (filtros.lat.trim()) params.set("lat", filtros.lat.trim());
  if (filtros.lon.trim()) params.set("lon", filtros.lon.trim());
  if (filtros.radio.trim()) params.set("radio", filtros.radio.trim());
  const query = params.toString();
  return `/api/buscar${query ? `?${query}` : ""}`;
}

function distancia(valor: number | null): string {
  return valor === null ? "—" : `${valor.toFixed(2)} km`;
}

export default function BusquedaAvanzadaPage() {
  const [formulario, setFormulario] = useState<Filtros>(filtrosVacios);
  const [aplicados, setAplicados] = useState<Filtros>(filtrosVacios);

  const catalogos = useApiData<CatalogosReportesDto>("/api/reportes", catalogosVacios);
  const { data, loading, error, reload } = useApiData<BusquedaDto>(
    construirPath(aplicados),
    { hitos: [], rutas: [] },
  );

  function actualizar(campo: keyof Filtros, valor: string) {
    setFormulario((actual) => ({ ...actual, [campo]: valor }));
  }

  const columnasHitos: Column<BusquedaHitoDto>[] = [
    { key: "nombre", header: "Hito", value: (row) => row.nombre },
    {
      key: "ubicacion",
      header: "Ubicación",
      value: (row) => `${row.parroquia}, ${row.municipio}, ${row.estado}`,
    },
    {
      key: "estado",
      header: "Estado operativo",
      value: (row) => row.estadoOperativo,
    },
    {
      key: "categorias",
      header: "Categorías",
      value: (row) => row.categorias.join(", "),
    },
    { key: "horario", header: "Disponibilidad", value: (row) => row.horario },
    {
      key: "calificacion",
      header: "Calificación",
      value: (row) => row.calificacionPromedio ?? -1,
      align: "right",
      cell: (row) =>
        row.calificacionPromedio === null ? (
          <span className="text-muted-soft">—</span>
        ) : (
          row.calificacionPromedio.toFixed(2)
        ),
    },
    {
      key: "distancia",
      header: "Distancia",
      value: (row) => row.distanciaKm ?? -1,
      align: "right",
      cell: (row) => distancia(row.distanciaKm),
    },
  ];

  const columnasRutas: Column<BusquedaRutaDto>[] = [
    { key: "nombre", header: "Ruta", value: (row) => row.nombre },
    {
      key: "ubicacion",
      header: "Ubicación",
      value: (row) => `${row.municipio}, ${row.estado}`,
    },
    { key: "tipo", header: "Tipo", value: (row) => row.tipo },
    {
      key: "duracion",
      header: "Duración (min)",
      value: (row) => row.duracionMin,
      align: "right",
      cell: (row) => formatNumber(row.duracionMin),
    },
    { key: "horario", header: "Mejor horario", value: (row) => row.mejorHorario },
    { key: "dificultad", header: "Dificultad", value: (row) => row.dificultad },
    {
      key: "categorias",
      header: "Categorías",
      value: (row) => row.categorias.join(", "),
    },
    {
      key: "guias",
      header: "Guías",
      value: (row) => row.guias.join(", ") || "—",
    },
    {
      key: "distancia",
      header: "Distancia mínima",
      value: (row) => row.distanciaKm ?? -1,
      align: "right",
      cell: (row) => distancia(row.distanciaKm),
    },
  ];

  return (
    <div>
      <PageHeader
        title="VA-01: Búsqueda avanzada de hitos y rutas"
        description="Filtros combinados por nombre, categoría, estado operativo y disponibilidad horaria, más radio geográfico sobre coordenadas. Los resultados se ordenan por relevancia y cercanía."
      />

      <Card className="p-4">
        <Panel label="Filtros">
          <form
            className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4"
            onSubmit={(event) => {
              event.preventDefault();
              setAplicados(formulario);
            }}
          >
            <Field label="Nombre">
              <TextInput
                value={formulario.q}
                placeholder="Ej.: Museo, Ruta…"
                onChange={(event) => actualizar("q", event.target.value)}
              />
            </Field>
            <Field label="Categoría">
              <SelectInput
                value={formulario.categoria}
                onChange={(event) => actualizar("categoria", event.target.value)}
              >
                <option value="">Todas</option>
                {catalogos.data.categorias.map((nombre) => (
                  <option key={nombre} value={nombre}>
                    {nombre}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Estado operativo">
              <SelectInput
                value={formulario.estado}
                onChange={(event) => actualizar("estado", event.target.value)}
              >
                <option value="">Todos</option>
                {estadosOperativos.map((nombre) => (
                  <option key={nombre} value={nombre}>
                    {nombre}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Día de visita">
              <SelectInput
                value={formulario.dia}
                onChange={(event) => actualizar("dia", event.target.value)}
              >
                <option value="">Cualquier día</option>
                {DIAS_SEMANA.map((dia) => (
                  <option key={dia} value={dia}>
                    {capitalizarDia(dia)}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Hora (24 h)">
              <TextInput
                type="time"
                value={formulario.hora}
                onChange={(event) => actualizar("hora", event.target.value)}
              />
            </Field>
            <Field label="Latitud">
              <TextInput
                inputMode="decimal"
                placeholder="10.4806"
                value={formulario.lat}
                onChange={(event) => actualizar("lat", event.target.value)}
              />
            </Field>
            <Field label="Longitud">
              <TextInput
                inputMode="decimal"
                placeholder="-66.9036"
                value={formulario.lon}
                onChange={(event) => actualizar("lon", event.target.value)}
              />
            </Field>
            <Field label="Radio (km)">
              <TextInput
                inputMode="decimal"
                placeholder="5"
                value={formulario.radio}
                onChange={(event) => actualizar("radio", event.target.value)}
              />
            </Field>
            <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4">
              <Button type="submit">Buscar</Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setFormulario(filtrosVacios);
                  setAplicados(filtrosVacios);
                }}
              >
                Limpiar
              </Button>
              <Button type="button" variant="secondary" onClick={reload}>
                Reintentar
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  const centro = { lat: "10.4806", lon: "-66.9036", radio: "5" };
                  setFormulario((actual) => ({ ...actual, ...centro }));
                  setAplicados((actual) => ({ ...actual, ...centro }));
                }}
              >
                Cerca del centro de Caracas
              </Button>
            </div>
          </form>
          <p className="mt-2 text-[9.5px] leading-relaxed text-muted">
            El radio geográfico usa la distancia Haversine entre las coordenadas indicadas y cada
            hito; para las rutas se toma la distancia mínima entre sus puntos de itinerario. Si
            indicás día u hora, solo se muestran los hitos disponibles en esa franja y las rutas
            cuyos hitos del itinerario están todos disponibles.
          </p>
        </Panel>

        {error ? (
          <div className="mt-4 rounded-md border border-rose-300 bg-rose-50 px-4 py-3 text-[11.5px] leading-relaxed text-rose-900">
            <p className="font-semibold">No se pudo ejecutar la búsqueda</p>
            <p className="mt-1 font-mono text-[10.5px]">{error}</p>
          </div>
        ) : null}

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <Panel label="Hitos encontrados">
            <p className="text-[22px] font-semibold leading-none">
              {formatNumber(data.hitos.length)}
            </p>
            <p className="mt-1 text-[9.5px] text-muted">
              Ordenados por relevancia del nombre y luego por cercanía.
            </p>
          </Panel>
          <Panel label="Rutas encontradas">
            <p className="text-[22px] font-semibold leading-none">
              {formatNumber(data.rutas.length)}
            </p>
            <p className="mt-1 text-[9.5px] text-muted">
              Ordenadas por relevancia del nombre y luego por cercanía mínima.
            </p>
          </Panel>
        </div>

        <div className="mt-4">
          <Panel label="Hitos turísticos">
            <DataTable
              rows={data.hitos}
              rowKey={(row) => row.id}
              columns={columnasHitos}
              searchText={(row) =>
                `${row.nombre} ${row.parroquia} ${row.municipio} ${row.estado} ${row.estadoOperativo} ${row.categorias.join(" ")} ${row.horario}`
              }
              searchPlaceholder="Buscar hito, ubicación o categoría…"
              pageSize={8}
              emptyLabel={
                loading
                  ? "Consultando…"
                  : "Ningún hito coincide con los filtros elegidos."
              }
              hint="La paginación, la búsqueda y el orden por columnas se aplican sobre el resultado de la API."
            />
          </Panel>
        </div>

        <div className="mt-4">
          <Panel label="Rutas turísticas">
            <DataTable
              rows={data.rutas}
              rowKey={(row) => row.id}
              columns={columnasRutas}
              searchText={(row) =>
                `${row.nombre} ${row.municipio} ${row.estado} ${row.tipo} ${row.dificultad} ${row.categorias.join(" ")} ${row.guias.join(" ")}`
              }
              searchPlaceholder="Buscar ruta, tipo, guía o categoría…"
              pageSize={8}
              emptyLabel={
                loading
                  ? "Consultando…"
                  : "Ninguna ruta coincide con los filtros elegidos."
              }
              hint="La disponibilidad horaria de una ruta exige que todos los hitos de su itinerario estén abiertos en la franja consultada."
            />
          </Panel>
        </div>
      </Card>
    </div>
  );
}
