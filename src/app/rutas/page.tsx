"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Panel } from "@/components/ui/Card";
import { Chip, ChipGroup, MultiChipGroup } from "@/components/ui/Chip";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ActionButton, DetailGrid } from "@/components/ui/Detail";
import { Field, SelectInput, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { apiGet, apiSend, describeApiError } from "@/lib/apiClient";
import {
  DIFICULTADES, MODOS_RUTA, TIPOS_RUTA,
  type CatalogosRuta, type OpcionRuta, type PuntoRuta, type Ruta, type RutaDatos,
} from "@/lib/rutas";
import { useForm } from "@/lib/useRows";

const rutaVacia: RutaDatos = {
  nombre: "", municipio: "", estado: "", tipo: "Fija",
  duracionMin: 0, mejorHorario: "08:00", dificultad: "Baja",
  creador: "", categorias: [], vias: [], guias: [], preferencias: [], itinerario: [],
};

function Opciones({ opciones, placeholder }: { opciones: OpcionRuta[]; placeholder: string }) {
  return (
    <>
      <option value="">{placeholder}</option>
      {opciones.map(({ id, nombre }) => <option key={id} value={id}>{nombre}</option>)}
    </>
  );
}

function SeleccionMultiple({
  opciones, valores, onToggle,
}: { opciones: OpcionRuta[]; valores: string[]; onToggle: (id: string) => void }) {
  return (
    <div className="max-h-32 space-y-1 overflow-auto">
      {opciones.map(({ id, nombre }) => (
        <label key={id} className="flex items-center gap-2 text-[11px] text-ink-soft">
          <input type="checkbox" checked={valores.includes(id)} onChange={() => onToggle(id)} />
          {nombre}
        </label>
      ))}
    </div>
  );
}

export default function RutasPage() {
  const form = useForm(rutaVacia);
  const [rows, setRows] = useState<Ruta[]>([]);
  const [catalogos, setCatalogos] = useState<CatalogosRuta | null>(null);
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Ruta | null>(null);
  const [clase, setClase] = useState<PuntoRuta["clase"]>("Hito");
  const [puntoId, setPuntoId] = useState("");
  const [filterTipo, setFilterTipo] = useState("");
  const [filterCategoria, setFilterCategoria] = useState("");

  const cargar = useCallback(async () => {
    setCargando(true);
    setError("");
    try {
      const [rutas, opciones] = await Promise.all([
        apiGet<{ data: Ruta[] }>("/api/rutas"),
        apiGet<{ data: CatalogosRuta }>("/api/rutas/catalogos"),
      ]);
      setRows(rutas.data);
      setCatalogos(opciones.data);
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { void cargar(); }, [cargar]);

  const values = form.values;
  const puntos = clase === "Hito" ? catalogos?.hitos ?? [] : catalogos?.paradas ?? [];
  const canEdit = Boolean(catalogos) && !cargando && !ocupado;
  const rutasFiltradas = rows.filter((ruta) =>
    (!filterTipo || ruta.tipo === filterTipo) &&
    (!filterCategoria || ruta.categorias.includes(filterCategoria)));

  function toggle(campo: "guias" | "vias" | "categorias" | "preferencias", id: string) {
    const actual = values[campo];
    form.set(campo, actual.includes(id) ? actual.filter((item) => item !== id) : [...actual, id]);
  }

  function addPunto() {
    if (!puntos.some(({ id }) => id === puntoId)) return;
    const via = clase === "Parada" ? catalogos?.paradas.find(({ id }) => id === puntoId)?.via : undefined;
    form.setValues({
      ...values,
      itinerario: [...values.itinerario, { clase, id: puntoId }],
      vias: via && !values.vias.includes(via) ? [...values.vias, via] : values.vias,
    });
    setPuntoId("");
  }

  function moverPunto(indice: number, paso: -1 | 1) {
    const itinerario = [...values.itinerario];
    const destino = indice + paso;
    if (destino < 0 || destino >= itinerario.length) return;
    [itinerario[indice], itinerario[destino]] = [itinerario[destino], itinerario[indice]];
    form.set("itinerario", itinerario);
  }

  function cancel() {
    form.reset();
    setEditingId(null);
    setPuntoId("");
  }

  function edit(ruta: Ruta) {
    form.load(ruta);
    setEditingId(ruta.id);
    setSelected(null);
    setError("");
    setAviso("");
    setPuntoId("");
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!canEdit) return;
    setError("");
    setAviso("");
    setOcupado(true);
    try {
      const path = editingId ? `/api/rutas/${encodeURIComponent(editingId)}` : "/api/rutas";
      const { data } = await apiSend<{ data: Ruta }>(path, editingId ? "PUT" : "POST", values);
      setRows((actual) => [...actual.filter((ruta) => ruta.id !== editingId), data]);
      setSelected(data);
      setAviso(editingId ? "Cambios guardados." : "Ruta creada.");
      cancel();
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setOcupado(false);
    }
  }

  async function borrar(ruta: Ruta) {
    if (!canEdit || !window.confirm(`¿Borrar la ruta «${ruta.nombre}» y su itinerario?`)) return;
    setOcupado(true);
    setError("");
    setAviso("");
    try {
      await apiSend(`/api/rutas/${encodeURIComponent(ruta.id)}`, "DELETE");
      setRows((actual) => actual.filter(({ id }) => id !== ruta.id));
      if (selected?.id === ruta.id) setSelected(null);
      if (editingId === ruta.id) cancel();
      setAviso("Ruta borrada.");
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setOcupado(false);
    }
  }

  function nombrePunto(punto: PuntoRuta) {
    const opciones = punto.clase === "Hito" ? catalogos?.hitos : catalogos?.paradas;
    return opciones?.find(({ id }) => id === punto.id)?.nombre ?? punto.id;
  }

  function nombres(ids: string[], opciones: OpcionRuta[] = []) {
    return ids.map((id) => opciones.find((opcion) => opcion.id === id)?.nombre ?? id).join(", ");
  }

  const columns: Column<Ruta>[] = [
    { key: "nombre", header: "Nombre", value: (ruta) => ruta.nombre },
    { key: "origen", header: "Municipio de origen", value: (ruta) => `${ruta.municipio}, ${ruta.estado}` },
    { key: "tipo", header: "Tipo", value: (ruta) => ruta.tipo, cell: (ruta) => <Chip>{ruta.tipo}</Chip> },
    {
      key: "duracion", header: "Duración", value: (ruta) => ruta.duracionMin,
      cell: (ruta) => `${ruta.duracionMin} min`,
    },
    { key: "dificultad", header: "Dificultad", value: (ruta) => ruta.dificultad },
    { key: "categorias", header: "Categorías", value: (ruta) => ruta.categorias.join(", ") },
    {
      key: "acciones", header: "Acciones", sortable: false, value: () => "",
      cell: (ruta) => (
        <div className="flex gap-2">
          <ActionButton onClick={() => setSelected(ruta)}>Ver</ActionButton>
          <ActionButton disabled={!canEdit} onClick={() => edit(ruta)}>Editar</ActionButton>
          <ActionButton disabled={!canEdit} tone="danger" onClick={() => void borrar(ruta)}>Borrar</ActionButton>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader title="Módulo: Ruta turística" description="Crea rutas y ordena sus hitos y paradas." />
      {cargando && <p className="mb-3 text-sm" role="status">Cargando rutas y catálogos…</p>}
      {error && (
        <div className="mb-3 flex items-center gap-2 rounded-sm border border-rose-200 bg-rose-50 p-2 text-sm text-rose-800">
          <p role="alert">{error}</p>
          {!catalogos && <Button variant="secondary" onClick={() => void cargar()}>Reintentar</Button>}
        </div>
      )}
      {aviso && <p className="mb-3 text-sm text-ink" role="status">{aviso}</p>}

      <Card className="p-4">
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,330px)_minmax(0,1fr)]">
          <Panel label={editingId ? "Editar ruta" : "Nueva ruta"}>
            <form onSubmit={save}>
              <fieldset disabled={!canEdit} className="min-w-0 space-y-2.5 disabled:opacity-60">
                <Field label="Nombre" htmlFor="ruta-nombre">
                  <TextInput id="ruta-nombre" required maxLength={80} value={values.nombre}
                    onChange={(event) => form.set("nombre", event.target.value)} />
                </Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Estado de origen" htmlFor="ruta-estado">
                    <SelectInput id="ruta-estado" required value={values.estado}
                      onChange={(event) => form.setValues({ ...values, estado: event.target.value, municipio: "" })}>
                      <Opciones opciones={(catalogos?.estados ?? []).map((estado) => ({ id: estado, nombre: estado }))}
                        placeholder="Selecciona" />
                    </SelectInput>
                  </Field>
                  <Field label="Municipio de origen" htmlFor="ruta-municipio">
                    <SelectInput id="ruta-municipio" required value={values.municipio} disabled={!values.estado}
                      onChange={(event) => form.set("municipio", event.target.value)}>
                      <Opciones opciones={(catalogos?.municipios ?? [])
                        .filter((municipio) => municipio.nombreEstado === values.estado)
                        .map(({ nombreMunicipio }) => ({ id: nombreMunicipio, nombre: nombreMunicipio }))}
                        placeholder="Selecciona" />
                    </SelectInput>
                  </Field>
                </div>
                <Field label="Tipo">
                  <ChipGroup ariaLabel="Tipo de ruta" options={TIPOS_RUTA} value={values.tipo}
                    onChange={(tipo) => form.setValues({
                      ...values, tipo, ...(tipo === "Fija" ? { creador: "", preferencias: [] } : {}),
                    })} />
                </Field>
                {values.tipo === "Dinámica" && (
                  <>
                    <Field label="Visitante creador" htmlFor="ruta-creador">
                      <SelectInput id="ruta-creador" required value={values.creador}
                        onChange={(event) => form.set("creador", event.target.value)}>
                        <Opciones opciones={catalogos?.visitantes ?? []} placeholder="Selecciona un visitante" />
                      </SelectInput>
                    </Field>
                    <Field label="Preferencias de transporte">
                      <MultiChipGroup ariaLabel="Preferencias de transporte" options={MODOS_RUTA}
                        values={values.preferencias} onToggle={(modo) => toggle("preferencias", modo)} />
                    </Field>
                  </>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Duración (min)" htmlFor="ruta-duracion">
                    <TextInput id="ruta-duracion" type="number" required min={1} max={2147483647}
                      value={values.duracionMin || ""} onChange={(event) => form.set("duracionMin", Number(event.target.value))} />
                  </Field>
                  <Field label="Mejor hora de inicio" htmlFor="ruta-horario">
                    <TextInput id="ruta-horario" type="time" required value={values.mejorHorario}
                      onChange={(event) => form.set("mejorHorario", event.target.value)} />
                  </Field>
                </div>
                <Field label="Dificultad" htmlFor="ruta-dificultad">
                  <SelectInput id="ruta-dificultad" value={values.dificultad}
                    onChange={(event) => form.set("dificultad", event.target.value as Ruta["dificultad"])}>
                    {DIFICULTADES.map((dificultad) => <option key={dificultad}>{dificultad}</option>)}
                  </SelectInput>
                </Field>
                <Field label="Categorías">
                  <MultiChipGroup ariaLabel="Categorías" options={catalogos?.categorias ?? []}
                    values={values.categorias} onToggle={(categoria) => toggle("categorias", categoria)} />
                </Field>
                <Field label="Guías">
                  <SeleccionMultiple opciones={catalogos?.guias ?? []} valores={values.guias}
                    onToggle={(id) => toggle("guias", id)} />
                </Field>
                <Field label="Vías que transita">
                  <SeleccionMultiple opciones={catalogos?.vias.map((via) => ({
                    ...via,
                    nombre: values.tipo === "Dinámica" ? `${via.nombre} · ${via.modos.join(", ")}` : via.nombre,
                  })) ?? []} valores={values.vias} onToggle={(id) => toggle("vias", id)} />
                </Field>
                <Field label="Itinerario">
                  {values.itinerario.length === 0 && (
                    <p className="text-[11px] text-muted-soft">Agrega al menos dos puntos.</p>
                  )}
                  <ol className="space-y-1 text-[11px] text-ink-soft">
                    {values.itinerario.map((punto, index) => (
                      <li key={index} className="flex items-center gap-1.5">
                        <span className="flex-1">{index + 1}. {nombrePunto(punto)} ({punto.clase})</span>
                        <ActionButton disabled={index === 0} title={`Subir punto ${index + 1}`}
                          onClick={() => moverPunto(index, -1)}>Subir</ActionButton>
                        <ActionButton disabled={index === values.itinerario.length - 1} title={`Bajar punto ${index + 1}`}
                          onClick={() => moverPunto(index, 1)}>Bajar</ActionButton>
                        <ActionButton tone="danger" title={`Quitar punto ${index + 1}`}
                          onClick={() => form.set("itinerario", values.itinerario.filter((_, i) => i !== index))}>Quitar</ActionButton>
                      </li>
                    ))}
                  </ol>
                  <div className="mt-2 grid grid-cols-[4.5rem_minmax(0,1fr)_auto] gap-1.5">
                    <SelectInput aria-label="Clase de punto" value={clase}
                      onChange={(event) => {
                        setClase(event.target.value as PuntoRuta["clase"]);
                        setPuntoId("");
                      }}>
                      <option>Hito</option>
                      <option>Parada</option>
                    </SelectInput>
                    <SelectInput aria-label="Punto del itinerario" value={puntoId}
                      onChange={(event) => setPuntoId(event.target.value)}>
                      <Opciones opciones={puntos} placeholder="Selecciona" />
                    </SelectInput>
                    <Button type="button" variant="secondary" onClick={addPunto} disabled={!puntoId}>Agregar</Button>
                  </div>
                </Field>
                <div className="flex gap-2 pt-1">
                  <Button type="submit">{editingId ? "Guardar cambios" : "Guardar ruta"}</Button>
                  <Button type="button" variant="secondary" onClick={cancel}>Cancelar</Button>
                </div>
              </fieldset>
            </form>
          </Panel>

          <Panel label="Listado">
            <DataTable rows={rutasFiltradas} rowKey={(ruta) => ruta.id} columns={columns} pageSize={5}
              searchText={(ruta) => [
                ruta.nombre, ruta.municipio, ruta.estado, ruta.tipo, ruta.dificultad, ...ruta.categorias,
                ...ruta.itinerario.map((punto) => punto.nombre),
              ].join(" ")}
              searchPlaceholder="Buscar por ruta, origen o punto…"
              filters={
                <>
                  <SelectInput aria-label="Filtrar por tipo" className="w-28" value={filterTipo}
                    onChange={(event) => setFilterTipo(event.target.value)}>
                    <option value="">Todos los tipos</option>
                    {TIPOS_RUTA.map((tipo) => <option key={tipo}>{tipo}</option>)}
                  </SelectInput>
                  <SelectInput aria-label="Filtrar por categoría" className="w-32" value={filterCategoria}
                    onChange={(event) => setFilterCategoria(event.target.value)}>
                    <Opciones opciones={(catalogos?.categorias ?? []).map((nombre) => ({ id: nombre, nombre }))}
                      placeholder="Todas las categorías" />
                  </SelectInput>
                </>
              } />
            {selected && (
              <div className="mt-4 border-t border-line pt-3">
                <Panel label={selected.nombre}>
                  <DetailGrid items={[
                    { label: "Origen", value: `${selected.municipio}, ${selected.estado}` },
                    { label: "Tipo", value: selected.tipo },
                    { label: "Duración", value: `${selected.duracionMin} min` },
                    { label: "Mejor hora de inicio", value: selected.mejorHorario },
                    { label: "Categorías", value: selected.categorias.join(", ") },
                    { label: "Guías", value: nombres(selected.guias, catalogos?.guias) },
                    { label: "Vías", value: nombres(selected.vias, catalogos?.vias) },
                    ...(selected.tipo === "Dinámica" ? [
                      { label: "Visitante creador", value: nombres([selected.creador], catalogos?.visitantes) },
                      { label: "Preferencias", value: selected.preferencias.join(", ") },
                    ] : []),
                  ]} />
                  <ol className="mt-3 list-decimal space-y-1 pl-5 text-[11.5px] text-ink-soft" aria-label="Itinerario">
                    {selected.itinerario.map((punto, index) => (
                      <li key={index}>{punto.nombre} ({punto.clase})</li>
                    ))}
                  </ol>
                  <Button className="mt-3" variant="secondary" onClick={() => setSelected(null)}>Cerrar ficha</Button>
                </Panel>
              </div>
            )}
          </Panel>
        </div>
      </Card>
    </div>
  );
}
