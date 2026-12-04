"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Panel } from "@/components/ui/Card";
import { StateChip } from "@/components/ui/Chip";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ActionButton, DetailGrid } from "@/components/ui/Detail";
import { EstadoCarga } from "@/components/ui/EstadoCarga";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { SelectorCatalogo } from "@/components/ui/SelectorCatalogo";
import { apiSend } from "@/lib/apiClient";
import {
  ESTADOS_INCIDENCIA, SEVERIDADES, type AccionIncidencia, type Incidencia, type IncidenciaDatos,
} from "@/lib/seguimiento";
import { useForm } from "@/lib/useRows";
import { useSeguimiento } from "@/lib/useSeguimiento";

const endpoint = "/api/incidencias";
const vacia: IncidenciaDatos = {
  reportante: "", clase: "Hito", objetivo: "", narrativa: "", severidad: "Bajo", detectada: "", estimada: "",
};
const actoVacio = { accion: "confirmar" as AccionIncidencia, institucion: "", severidad: "Bajo", prorroga: "", justificacion: "" };

function estadoVisible(i: Incidencia) {
  return i.estado === "Activa" && !i.activa ? "Fuera de plazo" : i.estado;
}

export default function IncidenciasPage() {
  const { filas, catalogo, cargando, bloqueado, error, aviso, cargar, ejecutar, actualizar, quitar } =
    useSeguimiento<Incidencia>(endpoint);
  const form = useForm(vacia);
  const acto = useForm(actoVacio);
  const [edicion, setEdicion] = useState<number | null>(null);
  const [ficha, setFicha] = useState<Incidencia | null>(null);
  const [filtroEstado, setFiltroEstado] = useState("");
  const [filtroSeveridad, setFiltroSeveridad] = useState("");
  const objetivos = (form.values.clase === "Hito" ? catalogo?.hitos : catalogo?.vias) ?? [];

  function mostrar(i: Incidencia) {
    setFicha(i);
    acto.load({
      ...actoVacio, accion: i.estado === "Preliminar" ? "confirmar" : "cerrar",
      institucion: i.confirma ?? "", severidad: i.severidad,
    });
  }

  function limpiar() {
    form.reset();
    setEdicion(null);
  }

  function guardar(event: FormEvent) {
    event.preventDefault();
    if (bloqueado) return;
    void ejecutar(async () => {
      const { data } = await apiSend<{ data: Incidencia }>(edicion ? `${endpoint}/${edicion}` : endpoint,
        edicion ? "PUT" : "POST", { ...form.values, detectada: form.values.detectada || catalogo?.ahora.slice(0, 16) });
      actualizar(data);
      mostrar(data);
      limpiar();
    }, edicion ? "Descripción actualizada." : "Incidencia registrada.");
  }

  function aplicar(event: FormEvent) {
    event.preventDefault();
    if (!ficha || bloqueado) return;
    void ejecutar(async () => {
      const { data } = await apiSend<{ data: Incidencia }>(`${endpoint}/${ficha.id}`, "PATCH", acto.values);
      actualizar(data);
      mostrar(data);
    }, "Gestión registrada.");
  }

  function borrar(i: Incidencia) {
    if (!window.confirm(`¿Borrar el reporte #${i.id}?`)) return;
    void ejecutar(async () => {
      await apiSend(`${endpoint}/${i.id}`, "DELETE");
      quitar(i.id);
      if (ficha?.id === i.id) setFicha(null);
    }, "Incidencia borrada.");
  }

  const columnas: Column<Incidencia>[] = [
    { key: "id", header: "Reporte", value: (i) => i.id, cell: (i) => `#${i.id}` },
    { key: "elemento", header: "Elemento afectado", value: (i) => i.elemento },
    { key: "severidad", header: "Severidad", value: (i) => i.severidad, cell: (i) => <StateChip value={i.severidad} /> },
    { key: "estado", header: "Estado", value: estadoVisible, cell: (i) => <StateChip value={estadoVisible(i)} /> },
    { key: "detectada", header: "Detectada", value: (i) => i.detectada, cell: (i) => i.detectada.slice(0, 16).replace("T", " ") },
    { key: "acciones", header: "Acciones", sortable: false, value: () => "", cell: (i) => (
      <div className="flex gap-2">
        <ActionButton onClick={() => mostrar(i)}>Ver</ActionButton>
        {i.estado !== "Resuelta" ? <ActionButton disabled={bloqueado}
          onClick={() => { setEdicion(i.id); form.load(i); setFicha(null); }}>Editar</ActionButton>
          : <ActionButton disabled={bloqueado} tone="danger" onClick={() => borrar(i)}>Borrar</ActionButton>}
      </div>
    ) },
  ];

  return (
    <>
      <PageHeader title="Incidencias en rutas" description="Reporta problemas en hitos o vías y consulta su seguimiento." />
      <EstadoCarga cargando={cargando} error={error} aviso={aviso} reintentar={!catalogo ? () => void cargar() : undefined} />
      <Card className="p-4">
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,330px)_minmax(0,1fr)]">
          <Panel label={edicion ? `Editar reporte #${edicion}` : "Reportar una incidencia"}>
            <form onSubmit={guardar}>
              <fieldset disabled={bloqueado} className="min-w-0 space-y-2.5 disabled:opacity-60">
                {!edicion && <>
                  <Field label="Quién reporta" htmlFor="inc-reportante">
                    <SelectorCatalogo id="inc-reportante" required opciones={catalogo?.reportantes ?? []} value={form.values.reportante}
                      onChange={(e) => form.set("reportante", e.target.value)} />
                  </Field>
                  <Field label="Tipo de elemento" htmlFor="inc-clase">
                    <SelectInput id="inc-clase" value={form.values.clase} onChange={(e) =>
                      form.setValues({ ...form.values, clase: e.target.value as IncidenciaDatos["clase"], objetivo: "" })}>
                      <option>Hito</option><option>Vía</option>
                    </SelectInput>
                  </Field>
                  <Field label="Elemento afectado" htmlFor="inc-objetivo">
                    <SelectorCatalogo id="inc-objetivo" required opciones={objetivos} value={form.values.objetivo}
                      onChange={(e) => form.set("objetivo", e.target.value)} />
                  </Field>
                  <Field label="Severidad" htmlFor="inc-severidad">
                    <SelectInput id="inc-severidad" value={form.values.severidad}
                      onChange={(e) => form.set("severidad", e.target.value as IncidenciaDatos["severidad"])}>
                      {SEVERIDADES.map((s) => <option key={s}>{s}</option>)}
                    </SelectInput>
                  </Field>
                  <Field label="Detección (Caracas)" htmlFor="inc-detectada">
                    <TextInput id="inc-detectada" required type="datetime-local"
                      value={form.values.detectada || catalogo?.ahora.slice(0, 16) || ""}
                      onChange={(e) => form.set("detectada", e.target.value)} />
                  </Field>
                  <Field label="Resolución estimada" htmlFor="inc-estimada">
                    <TextInput id="inc-estimada" required type="datetime-local" value={form.values.estimada}
                      onChange={(e) => form.set("estimada", e.target.value)} />
                  </Field>
                </>}
                <Field label="Descripción" htmlFor="inc-narrativa">
                  <TextArea id="inc-narrativa" required maxLength={4000} value={form.values.narrativa}
                    onChange={(e) => form.set("narrativa", e.target.value)} />
                </Field>
                <div className="flex gap-2">
                  <Button type="submit">{edicion ? "Guardar cambios" : "Registrar incidencia"}</Button>
                  <Button type="button" variant="secondary" onClick={limpiar}>Limpiar</Button>
                </div>
              </fieldset>
            </form>
          </Panel>

          <Panel label="Listado">
            <DataTable rows={filas.filter((i) => (!filtroEstado || estadoVisible(i) === filtroEstado) &&
              (!filtroSeveridad || i.severidad === filtroSeveridad))} rowKey={(i) => String(i.id)} columns={columnas} pageSize={5}
              searchText={(i) => `#${i.id} ${i.elemento} ${i.narrativa} ${i.clase}`} searchPlaceholder="Buscar por reporte o elemento…"
              filters={<>
                <SelectInput aria-label="Filtrar por estado" className="w-32" value={filtroEstado}
                  onChange={(e) => setFiltroEstado(e.target.value)}>
                  <option value="">Todos los estados</option>
                  {[...ESTADOS_INCIDENCIA, "Fuera de plazo"].map((s) => <option key={s}>{s}</option>)}
                </SelectInput>
                <SelectInput aria-label="Filtrar por severidad" className="w-32" value={filtroSeveridad}
                  onChange={(e) => setFiltroSeveridad(e.target.value)}>
                  <option value="">Toda severidad</option>
                  {SEVERIDADES.map((s) => <option key={s}>{s}</option>)}
                </SelectInput>
              </>} />
            {ficha && (
              <div className="mt-4 border-t border-line pt-3">
                <Panel label={`Reporte #${ficha.id} · ${ficha.elemento}`}>
                  <p className="mb-3 whitespace-pre-wrap text-xs">{ficha.narrativa}</p>
                  <DetailGrid items={[
                    { label: "Estado", value: estadoVisible(ficha) },
                    { label: "Reportante", value: catalogo?.reportantes.find(({ id }) => id === ficha.reportante)?.nombre },
                    { label: "Resolución estimada", value: ficha.estimada.replace("T", " ") },
                    ...(ficha.prorroga ? [{ label: "Prórroga", value: ficha.prorroga.replace("T", " ") },
                      { label: "Justificación", value: ficha.justificacion }] : []),
                    ...(ficha.confirma ? [{ label: "Confirmó", value: catalogo?.instituciones.find(({ id }) => id === ficha.confirma)?.nombre },
                      { label: "Fecha de confirmación", value: ficha.fechaConfirmacion?.replace("T", " ") }] : []),
                    ...(ficha.cierra ? [{ label: "Cerró", value: catalogo?.instituciones.find(({ id }) => id === ficha.cierra)?.nombre },
                      { label: "Fecha de cierre", value: ficha.fechaCierre?.replace("T", " ") }] : []),
                  ]} />
                  {ficha.estado !== "Resuelta" && <form className="mt-4 max-w-md" onSubmit={aplicar}>
                    <fieldset disabled={bloqueado} className="space-y-2">
                      <Field label="Gestión institucional" htmlFor="inc-accion">
                        <SelectInput id="inc-accion" value={acto.values.accion}
                          onChange={(e) => acto.set("accion", e.target.value as AccionIncidencia)}>
                          {ficha.estado === "Preliminar" ? <option value="confirmar">Confirmar</option> : <option value="cerrar">Cerrar</option>}
                          <option value="prorrogar">Prorrogar</option>
                        </SelectInput>
                      </Field>
                      <Field label="Institución" htmlFor="inc-institucion">
                        <SelectorCatalogo id="inc-institucion" required opciones={(catalogo?.instituciones ?? [])
                          .filter(({ id }) => !ficha.confirma || ficha.confirma === id)}
                          value={acto.values.institucion} onChange={(e) => acto.set("institucion", e.target.value)} />
                      </Field>
                      {acto.values.accion === "confirmar" && <Field label="Severidad confirmada" htmlFor="inc-ratifica">
                        <SelectInput id="inc-ratifica" value={acto.values.severidad} onChange={(e) => acto.set("severidad", e.target.value)}>
                          {SEVERIDADES.map((s) => <option key={s}>{s}</option>)}
                        </SelectInput>
                      </Field>}
                      {acto.values.accion === "prorrogar" && <>
                        <Field label="Nueva fecha de resolución" htmlFor="inc-prorroga">
                          <TextInput id="inc-prorroga" type="datetime-local" required value={acto.values.prorroga}
                            onChange={(e) => acto.set("prorroga", e.target.value)} />
                        </Field>
                        <Field label="Justificación" htmlFor="inc-justificacion">
                          <TextArea id="inc-justificacion" required value={acto.values.justificacion}
                            onChange={(e) => acto.set("justificacion", e.target.value)} />
                        </Field>
                      </>}
                      <Button type="submit">Registrar gestión</Button>
                    </fieldset>
                  </form>}
                  <Button type="button" className="mt-3" variant="secondary" onClick={() => setFicha(null)}>Cerrar ficha</Button>
                </Panel>
              </div>
            )}
          </Panel>
        </div>
      </Card>
    </>
  );
}
