"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Hint } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Field, SelectInput, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { apiGet, describeApiError } from "@/lib/apiClient";
import type { CatalogosRuta, Ruta } from "@/lib/rutas";
import type { HitoDto } from "@/server/hitos";
import type {
  AnclajeCercanoDto,
  ComercioEnRutaDto,
  CoordenadaRepetidaDto,
  ExperienciaEnRutaDto,
  IncidenciaParadaDto,
  SecuenciaDto,
  TiempoItinerarioDto,
  VisitanteVerificadoDto,
} from "@/server/consultas";

type Fila = Record<string, unknown>;

function claveHito(idJson: string): string {
  try {
    const partes = JSON.parse(idJson) as string[];
    return partes.map((parte) => encodeURIComponent(parte)).join("~");
  } catch {
    return "";
  }
}

export default function ConsultasPage() {
  const [catalogos, setCatalogos] = useState<CatalogosRuta | null>(null);
  const [rutas, setRutas] = useState<Ruta[]>([]);
  const [hitos, setHitos] = useState<HitoDto[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [hitoElegido, setHitoElegido] = useState("");
  const [latitud, setLatitud] = useState("10.5061");
  const [longitud, setLongitud] = useState("-66.9147");
  const [elevacion, setElevacion] = useState("886");
  const [radio, setRadio] = useState("");
  const [anclajes, setAnclajes] = useState<AnclajeCercanoDto[]>([]);

  const [rutaElegida, setRutaElegida] = useState("");
  const [tiempos, setTiempos] = useState<TiempoItinerarioDto[]>([]);

  const [paradaElegida, setParadaElegida] = useState("");
  const [incidencias, setIncidencias] = useState<IncidenciaParadaDto[]>([]);

  const [origen, setOrigen] = useState("");
  const [destino, setDestino] = useState("");
  const [secuencia, setSecuencia] = useState<SecuenciaDto[]>([]);

  const [coordenadas, setCoordenadas] = useState<CoordenadaRepetidaDto[]>([]);

  const [visitantesVerificados, setVisitantesVerificados] = useState<VisitanteVerificadoDto[]>([]);
  const [rutaComercios, setRutaComercios] = useState("");
  const [comerciosRuta, setComerciosRuta] = useState<ComercioEnRutaDto[]>([]);
  const [rutaExperiencias, setRutaExperiencias] = useState("");
  const [fechaExperiencias, setFechaExperiencias] = useState("");
  const [experienciasRuta, setExperienciasRuta] = useState<ExperienciaEnRutaDto[]>([]);

  useEffect(() => {
    async function cargar() {
      try {
        const [cat, lista, hitosApi] = await Promise.all([
          apiGet<{ data: CatalogosRuta }>("/api/rutas/catalogos"),
          apiGet<{ data: Ruta[] }>("/api/rutas"),
          apiGet<{ data: HitoDto[] }>("/api/hitos"),
        ]);
        setCatalogos(cat.data);
        setRutas(lista.data);
        setHitos(hitosApi.data);
      } catch (err) {
        setError(describeApiError(err));
      }
    }
    void cargar();
  }, []);

  async function consultar(ruta: string, fijar: (datos: never[]) => void) {
    try {
      const { data } = await apiGet<{ data: never[] }>(ruta);
      fijar(data);
      setError(null);
    } catch (err) {
      setError(describeApiError(err));
    }
  }

  const columnasAnclajes: Column<Fila>[] = [
    { key: "codigo", header: "Código", value: (fila) => String(fila.codigo ?? "") },
    { key: "hito", header: "Hito", value: (fila) => String(fila.nombreHito ?? "") },
    {
      key: "recurso",
      header: "Recurso 3D",
      value: (fila) => String(fila.idRecurso3d ?? ""),
    },
    {
      key: "radio",
      header: "Radio (m)",
      align: "right",
      value: (fila) => Number(fila.radioActivacion ?? 0),
    },
    {
      key: "distancia",
      header: "Distancia (m)",
      align: "right",
      value: (fila) => Number(fila.distanciaMetros ?? 0),
    },
    {
      key: "altitud",
      header: "Δ altitud (m)",
      align: "right",
      value: (fila) =>
        fila.diferenciaAltitud === null || fila.diferenciaAltitud === undefined
          ? "—"
          : Number(fila.diferenciaAltitud),
    },
  ];

  const columnasTiempos: Column<Fila>[] = [
    { key: "orden", header: "Orden", align: "right", value: (fila) => Number(fila.orden ?? 0) },
    { key: "clase", header: "Tipo", value: (fila) => String(fila.clase ?? "") },
    { key: "nombre", header: "Punto", value: (fila) => String(fila.nombre ?? "") },
    {
      key: "km",
      header: "Distancia (km)",
      align: "right",
      value: (fila) => Number(fila.distanciaKm ?? 0),
    },
    {
      key: "minutos",
      header: "Llegada (min)",
      align: "right",
      value: (fila) => Number(fila.minutos ?? 0),
    },
  ];

  const columnasIncidencias: Column<Fila>[] = [
    {
      key: "reporte",
      header: "Reporte",
      align: "right",
      value: (fila) => Number(fila.nroReporte ?? 0),
    },
    { key: "via", header: "Vía", value: (fila) => String(fila.via ?? "") },
    { key: "narrativa", header: "Narrativa", value: (fila) => String(fila.narrativa ?? "") },
    { key: "severidad", header: "Severidad", value: (fila) => String(fila.severidad ?? "") },
    {
      key: "estimada",
      header: "Resolución estimada",
      value: (fila) => String(fila.fechaEstimadaResolucion ?? ""),
    },
  ];

  const columnasSecuencia: Column<Fila>[] = [
    { key: "ruta", header: "Ruta", value: (fila) => String(fila.nombreRuta ?? "") },
    { key: "orden", header: "Orden", align: "right", value: (fila) => Number(fila.orden ?? 0) },
    { key: "clase", header: "Tipo", value: (fila) => String(fila.clase ?? "") },
    { key: "nombre", header: "Punto", value: (fila) => String(fila.nombre ?? "") },
  ];

  const columnasCoordenadas: Column<Fila>[] = [
    { key: "latitud", header: "Latitud", align: "right", value: (fila) => String(fila.latitud ?? "") },
    { key: "longitud", header: "Longitud", align: "right", value: (fila) => String(fila.longitud ?? "") },
    { key: "cantidad", header: "Hitos", align: "right", value: (fila) => Number(fila.cantidad ?? 0) },
    { key: "hitos", header: "Detalle", value: (fila) => String(fila.hitos ?? "") },
  ];

  const columnasVisitantes: Column<Fila>[] = [
    { key: "documento", header: "Documento", value: (fila) => String(fila.documento ?? "") },
    { key: "nombre", header: "Visitante", value: (fila) => String(fila.nombre ?? "") },
    { key: "recorridos", header: "Recorridos completados", align: "right", value: (fila) => Number(fila.recorridosCompletados ?? 0) },
    { key: "hitos", header: "Hitos verificados", align: "right", value: (fila) => Number(fila.hitosVerificados ?? 0) },
    { key: "evaluaciones", header: "Evaluaciones", align: "right", value: (fila) => Number(fila.evaluaciones ?? 0) },
  ];

  const columnasComercios: Column<Fila>[] = [
    { key: "rif", header: "RIF", value: (fila) => String(fila.rif ?? "") },
    { key: "razon", header: "Comercio", value: (fila) => String(fila.razonSocial ?? "") },
    { key: "categoria", header: "Categoría", value: (fila) => String(fila.categoriaComercial ?? "") },
    { key: "aforo", header: "Aforo", align: "right", value: (fila) => Number(fila.aforo ?? 0) },
    { key: "experiencias", header: "Experiencias vigentes", align: "right", value: (fila) => Number(fila.experienciasVigentes ?? 0) },
  ];

  const columnasExperiencias: Column<Fila>[] = [
    { key: "titulo", header: "Experiencia", value: (fila) => String(fila.titulo ?? "") },
    { key: "activacion", header: "Desde", value: (fila) => String(fila.activacion ?? "") },
    { key: "vencimiento", header: "Hasta", value: (fila) => String(fila.vencimiento ?? "") },
    { key: "precio", header: "Precio", align: "right", value: (fila) => Number(fila.precio ?? 0) },
    { key: "cupo", header: "Cupo", align: "right", value: (fila) => Number(fila.cupo ?? 0) },
    { key: "descuento", header: "Descuento %", align: "right", value: (fila) => Number(fila.descuento ?? 0) },
    { key: "codigo", header: "Código", value: (fila) => String(fila.codigo ?? "—") },
    { key: "comercio", header: "Comercio", value: (fila) => String(fila.comercio ?? "—") },
  ];

  function rutaComoFiltro(id: string): string {
    const ruta = rutas.find((item) => item.id === id);
    if (!ruta) return "";
    return `nombre=${encodeURIComponent(ruta.nombre)}&municipio=${encodeURIComponent(ruta.municipio)}&estado=${encodeURIComponent(ruta.estado)}`;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Consultas del enunciado"
        description="Las consultas que el enunciado y la Primera Entrega marcan como indispensables y que no estaban implementadas."
        hint="Cada bloque llama a una función de solo lectura de PostgreSQL y muestra el resultado con paginado, búsqueda y orden por columnas."
      />

      {error ? (
        <Card className="border-rose-200 bg-rose-50/70 p-4 text-[12.5px] text-rose-900">
          {error}
        </Card>
      ) : null}

      <Card className="p-5">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
          C-01 y P-10 · Recursos 3D a cargar en la vista AR
        </p>
        <div className="mt-3">
          <Field label="Partir de un hito (rellena sus coordenadas)" htmlFor="consulta-hito">
            <SelectInput
              id="consulta-hito"
              value={hitoElegido}
              onChange={(event) => {
                const id = event.target.value;
                setHitoElegido(id);
                const hito = hitos.find((item) => item.id === id);
                if (!hito) return;
                setLatitud(hito.latitud);
                setLongitud(hito.longitud);
                setElevacion(hito.elevacion ?? "");
              }}
            >
              <option value="">Elegir un hito…</option>
              {hitos.map((hito) => (
                <option key={hito.id} value={hito.id}>
                  {hito.nombreHito} · {hito.nombreParroquia}, {hito.nombreMunicipio}
                </option>
              ))}
            </SelectInput>
          </Field>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-4">
          <Field label="Latitud" htmlFor="consulta-latitud">
            <TextInput
              id="consulta-latitud"
              value={latitud}
              onChange={(event) => setLatitud(event.target.value)}
            />
          </Field>
          <Field label="Longitud" htmlFor="consulta-longitud">
            <TextInput
              id="consulta-longitud"
              value={longitud}
              onChange={(event) => setLongitud(event.target.value)}
            />
          </Field>
          <Field label="Elevación" htmlFor="consulta-elevacion">
            <TextInput
              id="consulta-elevacion"
              value={elevacion}
              onChange={(event) => setElevacion(event.target.value)}
            />
          </Field>
          <Field label="Radio máximo (m)" htmlFor="consulta-radio">
            <TextInput
              id="consulta-radio"
              value={radio}
              onChange={(event) => setRadio(event.target.value)}
              placeholder="opcional"
            />
          </Field>
        </div>
        <div className="mt-3">
          <Button
            type="button"
            onClick={() =>
              void consultar(
                `/api/consultas/anclajes-cercanos?latitud=${encodeURIComponent(latitud)}&longitud=${encodeURIComponent(longitud)}${elevacion ? `&elevacion=${encodeURIComponent(elevacion)}` : ""}${radio ? `&radio=${encodeURIComponent(radio)}` : ""}`,
                setAnclajes as (datos: never[]) => void,
              )
            }
          >
            Buscar anclajes
          </Button>
        </div>
        <div className="mt-4">
          <DataTable
            rows={anclajes as unknown as Fila[]}
            rowKey={(fila) => String(fila.codigo)}
            columns={columnasAnclajes}
            searchText={(fila) =>
              [fila.codigo, fila.nombreHito, fila.idRecurso3d].join(" ")
            }
            searchPlaceholder="Buscar anclaje…"
            pageSize={5}
          />
        </div>
        <Hint>
          Devuelve los puntos de anclaje cuyo radio de activación alcanza la posición indicada,
          con la distancia y la diferencia de altitud. Elegí un hito para no tener que recordar
          sus coordenadas, o escribilas a mano.
        </Hint>
      </Card>

      <Card className="p-5">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
          C-03 · Tiempo estimado de llegada a cada punto
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <Field label="Ruta" htmlFor="consulta-ruta">
            <SelectInput
              id="consulta-ruta"
              value={rutaElegida}
              onChange={(event) => setRutaElegida(event.target.value)}
            >
              <option value="">Seleccione…</option>
              {rutas.map((ruta) => (
                <option key={ruta.id} value={ruta.id}>
                  {ruta.nombre} · {ruta.municipio}, {ruta.estado}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Button
            type="button"
            onClick={() => {
              const ruta = rutas.find((item) => item.id === rutaElegida);
              if (!ruta) return;
              void consultar(
                `/api/consultas/tiempos-itinerario?nombre=${encodeURIComponent(ruta.nombre)}&municipio=${encodeURIComponent(ruta.municipio)}&estado=${encodeURIComponent(ruta.estado)}`,
                setTiempos as (datos: never[]) => void,
              );
            }}
          >
            Calcular tiempos
          </Button>
        </div>
        <div className="mt-4">
          <DataTable
            rows={tiempos as unknown as Fila[]}
            rowKey={(fila) => String(fila.orden)}
            columns={columnasTiempos}
            searchText={(fila) => [fila.clase, fila.nombre].join(" ")}
            searchPlaceholder="Buscar punto…"
            pageSize={5}
          />
        </div>
        <Hint>
          La duración estimada de la ruta se reparte en proporción a la distancia recorrida, así
          que el último punto llega exactamente a esa duración.
        </Hint>
      </Card>

      <Card className="p-5">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
          C-04 · Incidencias críticas activas en la vía de una parada
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <Field label="Parada" htmlFor="consulta-parada">
            <SelectInput
              id="consulta-parada"
              value={paradaElegida}
              onChange={(event) => setParadaElegida(event.target.value)}
            >
              <option value="">Seleccione…</option>
              {(catalogos?.paradas ?? []).map((parada) => (
                <option key={parada.id} value={parada.id}>
                  {parada.nombre}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Button
            type="button"
            onClick={() => {
              if (!paradaElegida) return;
              void consultar(
                `/api/consultas/incidencias-parada?codigo=${encodeURIComponent(paradaElegida)}`,
                setIncidencias as (datos: never[]) => void,
              );
            }}
          >
            Ver incidencias
          </Button>
        </div>
        <div className="mt-4">
          <DataTable
            rows={incidencias as unknown as Fila[]}
            rowKey={(fila) => String(fila.nroReporte)}
            columns={columnasIncidencias}
            searchText={(fila) => [fila.via, fila.narrativa, fila.severidad].join(" ")}
            searchPlaceholder="Buscar incidencia…"
            pageSize={5}
          />
        </div>
      </Card>

      <Card className="p-5">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
          C-07 · Secuencia ordenada entre un origen y un destino
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Origen" htmlFor="consulta-origen">
            <SelectInput
              id="consulta-origen"
              value={origen}
              onChange={(event) => setOrigen(event.target.value)}
            >
              <option value="">Seleccione…</option>
              {(catalogos?.hitos ?? []).map((hito) => (
                <option key={hito.id} value={hito.id}>
                  {hito.nombre}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Destino" htmlFor="consulta-destino">
            <SelectInput
              id="consulta-destino"
              value={destino}
              onChange={(event) => setDestino(event.target.value)}
            >
              <option value="">Seleccione…</option>
              {(catalogos?.hitos ?? []).map((hito) => (
                <option key={hito.id} value={hito.id}>
                  {hito.nombre}
                </option>
              ))}
            </SelectInput>
          </Field>
        </div>
        <div className="mt-3">
          <Button
            type="button"
            onClick={() => {
              if (!origen || !destino) return;
              void consultar(
                `/api/consultas/secuencia?origen=${encodeURIComponent(claveHito(origen))}&destino=${encodeURIComponent(claveHito(destino))}`,
                setSecuencia as (datos: never[]) => void,
              );
            }}
          >
            Ver secuencia
          </Button>
        </div>
        <div className="mt-4">
          <DataTable
            rows={secuencia as unknown as Fila[]}
            rowKey={(fila) => `${String(fila.nombreRuta)}-${String(fila.orden)}`}
            columns={columnasSecuencia}
            searchText={(fila) => [fila.nombreRuta, fila.clase, fila.nombre].join(" ")}
            searchPlaceholder="Buscar punto…"
            pageSize={5}
          />
        </div>
        <Hint>
          Muestra el tramo ordenado de cada ruta cuyo itinerario contiene los dos hitos.
        </Hint>
      </Card>

      <Card className="p-5">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
          P-09 · Hitos que comparten la misma coordenada
        </p>
        <div className="mt-3">
          <Button
            type="button"
            onClick={() =>
              void consultar(
                "/api/consultas/coordenadas-repetidas",
                setCoordenadas as (datos: never[]) => void,
              )
            }
          >
            Buscar coordenadas repetidas
          </Button>
        </div>
        <div className="mt-4">
          <DataTable
            rows={coordenadas as unknown as Fila[]}
            rowKey={(fila) => `${String(fila.latitud)}-${String(fila.longitud)}`}
            columns={columnasCoordenadas}
            searchText={(fila) => String(fila.hitos ?? "")}
            searchPlaceholder="Buscar hito…"
            pageSize={5}
          />
        </div>
      </Card>

      <Card className="p-5">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
          C-05 · Visitantes con recorrido completado, paso verificado y evaluación
        </p>
        <div className="mt-3">
          <Button
            type="button"
            onClick={() =>
              void consultar(
                "/api/consultas/visitantes-verificados",
                setVisitantesVerificados as (datos: never[]) => void,
              )
            }
          >
            Buscar visitantes
          </Button>
        </div>
        <div className="mt-4">
          <DataTable
            rows={visitantesVerificados as unknown as Fila[]}
            rowKey={(fila) => String(fila.documento)}
            columns={columnasVisitantes}
            searchText={(fila) => [fila.documento, fila.nombre].join(" ")}
            searchPlaceholder="Buscar visitante…"
            pageSize={5}
          />
        </div>
        <Hint>
          Cruza recorridos completados, hitos marcados en un recorrido guiado o visitas
          registradas, y evaluaciones emitidas por el mismo visitante.
        </Hint>
      </Card>

      <Card className="p-5">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
          C-06 · Comercios aliados con experiencias vigentes en una ruta
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <Field label="Ruta" htmlFor="consulta-comercios-ruta">
            <SelectInput
              id="consulta-comercios-ruta"
              value={rutaComercios}
              onChange={(event) => setRutaComercios(event.target.value)}
            >
              <option value="">Seleccione…</option>
              {rutas.map((ruta) => (
                <option key={ruta.id} value={ruta.id}>
                  {ruta.nombre} · {ruta.municipio}, {ruta.estado}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Button
            type="button"
            onClick={() => {
              const filtro = rutaComoFiltro(rutaComercios);
              if (!filtro) return;
              void consultar(
                `/api/consultas/comercios-en-ruta?${filtro}`,
                setComerciosRuta as (datos: never[]) => void,
              );
            }}
          >
            Ver comercios
          </Button>
        </div>
        <div className="mt-4">
          <DataTable
            rows={comerciosRuta as unknown as Fila[]}
            rowKey={(fila) => String(fila.rif)}
            columns={columnasComercios}
            searchText={(fila) => [fila.rif, fila.razonSocial, fila.categoriaComercial].join(" ")}
            searchPlaceholder="Buscar comercio…"
            pageSize={5}
          />
        </div>
        <Hint>
          Lista los comercios con experiencias activas hoy en la ruta elegida, con su
          categoría, aforo y cantidad de experiencias vigentes.
        </Hint>
      </Card>

      <Card className="p-5">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
          C-09 · Experiencias promocionales vigentes para una ruta en una fecha
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <Field label="Ruta" htmlFor="consulta-experiencias-ruta">
            <SelectInput
              id="consulta-experiencias-ruta"
              value={rutaExperiencias}
              onChange={(event) => setRutaExperiencias(event.target.value)}
            >
              <option value="">Seleccione…</option>
              {rutas.map((ruta) => (
                <option key={ruta.id} value={ruta.id}>
                  {ruta.nombre} · {ruta.municipio}, {ruta.estado}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Fecha" htmlFor="consulta-experiencias-fecha">
            <TextInput
              id="consulta-experiencias-fecha"
              type="date"
              value={fechaExperiencias}
              onChange={(event) => setFechaExperiencias(event.target.value)}
            />
          </Field>
          <Button
            type="button"
            onClick={() => {
              const filtro = rutaComoFiltro(rutaExperiencias);
              if (!filtro) return;
              void consultar(
                `/api/consultas/experiencias-en-ruta?${filtro}${fechaExperiencias ? `&fecha=${encodeURIComponent(fechaExperiencias)}` : ""}`,
                setExperienciasRuta as (datos: never[]) => void,
              );
            }}
          >
            Ver experiencias
          </Button>
        </div>
        <div className="mt-4">
          <DataTable
            rows={experienciasRuta as unknown as Fila[]}
            rowKey={(fila) => String(fila.id)}
            columns={columnasExperiencias}
            searchText={(fila) => [fila.titulo, fila.codigo, fila.comercio].join(" ")}
            searchPlaceholder="Buscar experiencia…"
            pageSize={5}
          />
        </div>
        <Hint>
          Muestra las experiencias cuya vigencia incluye la fecha (por defecto, hoy) para
          la ruta elegida, con precio, cupo, descuento y comercio responsable.
        </Hint>
      </Card>
    </div>
  );
}
