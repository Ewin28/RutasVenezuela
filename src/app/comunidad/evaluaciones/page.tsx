"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Panel } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ActionButton, DetailGrid } from "@/components/ui/Detail";
import { EstadoCarga } from "@/components/ui/EstadoCarga";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { SelectorCatalogo } from "@/components/ui/SelectorCatalogo";
import { StarRating, Stars } from "@/components/ui/Stars";
import { apiSend } from "@/lib/apiClient";
import type { Actividad, Evaluacion, EvaluacionDatos } from "@/lib/seguimiento";
import { useForm } from "@/lib/useRows";
import { useSeguimiento } from "@/lib/useSeguimiento";

const endpoint = "/api/evaluaciones";
const endpointActividad = "/api/actividad";
const vacia: EvaluacionDatos = {
  visitante: "", clase: "Hito", objetivo: "", calificacion: 0, seguridad: 0, opinion: "",
};
const actividadVacia = { visitante: "", clase: "Visita" as Actividad["clase"], objetivo: "", momento: "" };

function fechaVisible(valor: string) {
  return valor.replace("T", " ");
}

export default function EvaluacionesPage() {
  const [tipo, setTipo] = useState("");

  const { filas, actividad, setActividad, catalogo, cargando, bloqueado, error, aviso, cargar, ejecutar, actualizar, quitar } =
    useSeguimiento<Evaluacion>(`${endpoint}?${new URLSearchParams({ clase: tipo })}`, true);
  const form = useForm(vacia);
  const registro = useForm(actividadVacia);
  const [edicion, setEdicion] = useState<number | null>(null);
  const [ficha, setFicha] = useState<Evaluacion | null>(null);

  function limpiar() {
    form.reset();
    setEdicion(null);
  }

  function guardar(event: FormEvent) {
    event.preventDefault();
    if (bloqueado) return;
    void ejecutar(async () => {
      const { data } = await apiSend<{ data: Evaluacion }>(edicion ? `${endpoint}/${edicion}` : endpoint,
        edicion ? "PUT" : "POST", form.values);
      actualizar(data);
      setFicha(data);
      limpiar();
    }, edicion ? "Evaluación actualizada." : "Evaluación publicada.");
  }

  function borrar(evaluacion: Evaluacion) {
    if (!window.confirm(`¿Borrar la evaluación #${evaluacion.id}?`)) return;
    void ejecutar(async () => {
      await apiSend(`${endpoint}/${evaluacion.id}`, "DELETE");
      quitar(evaluacion.id);
      if (ficha?.id === evaluacion.id) setFicha(null);
      if (edicion === evaluacion.id) limpiar();
    }, "Evaluación borrada.");
  }

  function guardarActividad(event: FormEvent) {
    event.preventDefault();
    if (bloqueado) return;
    void ejecutar(async () => {
      const { data } = await apiSend<{ data: Actividad[] }>(endpointActividad, "POST", registro.values);
      setActividad(data);
      registro.reset();
    }, registro.values.clase === "Visita" ? "Visita registrada." : "Recorrido iniciado.");
  }

  function actuarActividad(fila: Actividad, metodo: "PATCH" | "DELETE") {
    if (metodo === "DELETE" && !window.confirm(`¿Borrar el registro de «${fila.elemento}»?`)) return;
    void ejecutar(async () => {
      const { data } = await apiSend<{ data: Actividad[] }>(endpointActividad, metodo, fila);
      setActividad(data);
    }, metodo === "PATCH" ? "Recorrido completado." : "Registro borrado.");
  }

  const columnas: Column<Evaluacion>[] = [
    { key: "id", header: "Código", value: (e) => e.id, cell: (e) => `#${e.id}` },
    { key: "visitante", header: "Visitante", value: (e) => e.nombreVisitante },
    { key: "elemento", header: "Lugar o ruta", value: (e) => e.elemento },
    { key: "califica", header: "Calificación", value: (e) => e.calificacion, cell: (e) => <Stars value={e.calificacion} /> },
    { key: "seguridad", header: "Seguridad", value: (e) => e.seguridad, cell: (e) => `${e.seguridad}/5` },
    { key: "emitida", header: "Fecha", value: (e) => e.emitida, cell: (e) => e.emitida.slice(0, 10) },
    { key: "acciones", header: "Acciones", sortable: false, value: () => "", cell: (e) => (
      <div className="flex gap-2">
        <ActionButton onClick={() => setFicha(e)}>Ver</ActionButton>
        <ActionButton disabled={bloqueado} onClick={() => { setEdicion(e.id); form.load(e); setFicha(null); }}>Editar</ActionButton>
        <ActionButton disabled={bloqueado} tone="danger" onClick={() => borrar(e)}>Borrar</ActionButton>
      </div>
    ) },
  ];

  const columnasActividad: Column<Actividad>[] = [
    { key: "visitante", header: "Visitante", value: (a) => a.nombreVisitante },
    { key: "clase", header: "Tipo", value: (a) => a.clase },
    { key: "elemento", header: "Lugar o ruta", value: (a) => a.elemento },
    { key: "momento", header: "Fecha", value: (a) => a.momento, cell: (a) => fechaVisible(a.momento) },
    { key: "completado", header: "Estado", value: (a) => a.clase === "Visita" ? "Registrada" : a.completado ? "Completado" : "En curso" },
    { key: "acciones", header: "Acciones", sortable: false, value: () => "", cell: (a) => (
      <div className="flex gap-2">
        {a.clase === "Recorrido" && !a.completado && <ActionButton disabled={bloqueado}
          onClick={() => actuarActividad(a, "PATCH")}>Completar</ActionButton>}
        <ActionButton disabled={bloqueado} tone="danger" onClick={() => actuarActividad(a, "DELETE")}>Borrar</ActionButton>
      </div>
    ) },
  ];

  return (
    <>
      <PageHeader title="Evaluaciones verificadas" description="Califica un hito visitado o una ruta completada." />
      <EstadoCarga cargando={cargando} error={error} aviso={aviso} reintentar={!catalogo ? () => void cargar() : undefined} />
      <Card className="p-4">
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,330px)_minmax(0,1fr)]">
          <Panel label={edicion ? `Editar evaluación #${edicion}` : "Publicar una evaluación"}>
            <form onSubmit={guardar}>
              <fieldset disabled={bloqueado} className="min-w-0 space-y-2.5 disabled:opacity-60">
                <Field label="Visitante que evalúa" htmlFor="ev-visitante">
                  {edicion ? (
                    <TextInput
                      id="ev-visitante"
                      value={form.values.visitante}
                      readOnly
                      aria-describedby="ev-visitante-ayuda"
                    />
                  ) : (
                    <SelectorCatalogo
                      id="ev-visitante"
                      required
                      opciones={catalogo?.visitantes ?? []}
                      value={form.values.visitante}
                      onChange={(e) => form.set("visitante", e.target.value)}
                    />
                  )}
                  <p id="ev-visitante-ayuda" className="mt-1 text-[10.5px] text-muted">
                    {edicion
                      ? "Solo puede editar quien emitió la evaluación y dentro de los 7 días."
                      : "Quien emite la evaluación debe tener una visita o un recorrido verificado."}
                  </p>
                </Field>
                {!edicion && <>
                  <Field label="Tipo de evaluación" htmlFor="ev-clase">
                    <SelectInput id="ev-clase" value={form.values.clase} onChange={(e) =>
                      form.setValues({ ...form.values, clase: e.target.value as EvaluacionDatos["clase"], objetivo: "" })}>
                      <option>Hito</option><option>Ruta</option>
                    </SelectInput>
                  </Field>
                  <Field label="Lugar o ruta que evalúa" htmlFor="ev-objetivo">
                    <SelectorCatalogo id="ev-objetivo" required value={form.values.objetivo}
                      opciones={(form.values.clase === "Ruta" ? catalogo?.rutas : catalogo?.hitos) ?? []}
                      onChange={(e) => form.set("objetivo", e.target.value)} />
                  </Field>
                </>}
                <Field label="Calificación · M42">
                  <StarRating label="Calificación · M42" value={form.values.calificacion} onChange={(n) => form.set("calificacion", n)} />
                </Field>
                <Field label="Seguridad percibida · M42">
                  <StarRating label="Seguridad percibida · M42" value={form.values.seguridad} onChange={(n) => form.set("seguridad", n)} />
                </Field>
                <Field label="Opinión" htmlFor="ev-opinion">
                  <TextArea id="ev-opinion" required maxLength={4000} value={form.values.opinion}
                    onChange={(e) => form.set("opinion", e.target.value)} />
                </Field>
                <div className="flex gap-2">
                  <Button type="submit" disabled={!form.values.calificacion || !form.values.seguridad}>
                    {edicion ? "Guardar cambios" : "Publicar evaluación"}</Button>
                  <Button type="button" variant="secondary" onClick={limpiar}>Limpiar</Button>
                </div>
              </fieldset>
            </form>
          </Panel>
          <Panel label="Listado">
            <DataTable rows={filas} rowKey={(e) => String(e.id)} columns={columnas} pageSize={5}
              searchText={(e) => `#${e.id} ${e.nombreVisitante} ${e.elemento} ${e.opinion}`}
              searchPlaceholder="Buscar por visitante o lugar…"
              filters={<SelectInput aria-label="Filtrar por tipo" className="w-32" value={tipo} onChange={(e) => setTipo(e.target.value)}>
                <option value="">Todos los tipos</option><option>Hito</option><option>Ruta</option>
              </SelectInput>} />
            {ficha && <div className="mt-4 border-t border-line pt-3">
              <Panel label={`Evaluación #${ficha.id} · ${ficha.elemento}`}>
                <p className="mb-3 whitespace-pre-wrap text-xs">{ficha.opinion}</p>
                <DetailGrid items={[
                  { label: "Visitante", value: ficha.nombreVisitante },
                  { label: "Fecha", value: fechaVisible(ficha.emitida) },
                  { label: "Calificación", value: `${ficha.calificacion}/5` },
                  { label: "Seguridad", value: `${ficha.seguridad}/5` },
                  { label: "Actividad · M45", value: <Chip tone="success">Verificada</Chip> },
                ]} />
                <Button className="mt-3" variant="secondary" onClick={() => setFicha(null)}>Cerrar ficha</Button>
              </Panel>
            </div>}
          </Panel>
        </div>
      </Card>

      <Card className="mt-4 p-4">
        <details>
          <summary className="cursor-pointer text-sm font-medium">Visitas y recorridos</summary>
          <div className="mt-3 grid items-start gap-4 lg:grid-cols-[minmax(0,330px)_minmax(0,1fr)]">
            <Panel label="Registrar actividad">
              <form onSubmit={guardarActividad}>
                <fieldset disabled={bloqueado} className="min-w-0 space-y-2.5 disabled:opacity-60">
                  <Field label="Visitante de la actividad" htmlFor="act-visitante">
                    <SelectorCatalogo id="act-visitante" required opciones={catalogo?.visitantes ?? []} value={registro.values.visitante}
                      onChange={(e) => registro.set("visitante", e.target.value)} />
                  </Field>
                  <Field label="Tipo de actividad" htmlFor="act-clase">
                    <SelectInput id="act-clase" value={registro.values.clase} onChange={(e) =>
                      registro.setValues({ ...registro.values, clase: e.target.value as Actividad["clase"], objetivo: "" })}>
                      <option>Visita</option><option>Recorrido</option>
                    </SelectInput>
                  </Field>
                  <Field label="Lugar o ruta de la actividad" htmlFor="act-objetivo">
                    <SelectorCatalogo id="act-objetivo" required value={registro.values.objetivo}
                      opciones={(registro.values.clase === "Recorrido" ? catalogo?.rutas : catalogo?.hitos) ?? []}
                      onChange={(e) => registro.set("objetivo", e.target.value)} />
                  </Field>
                  <Field label="Fecha y hora (Caracas, opcional)" htmlFor="act-momento">
                    <TextInput id="act-momento" type="datetime-local" value={registro.values.momento}
                      onChange={(e) => registro.set("momento", e.target.value)} />
                    <p className="text-[11px] text-muted-soft">En blanco, se usa la hora del registro.</p>
                  </Field>
                  <Button type="submit">{registro.values.clase === "Visita" ? "Registrar visita" : "Iniciar recorrido"}</Button>
                </fieldset>
              </form>
            </Panel>
            <Panel label="Actividad registrada">
              <DataTable rows={actividad} columns={columnasActividad} pageSize={5}
                rowKey={(a) => JSON.stringify([a.clase, a.visitante, a.objetivo, a.momento])}
                searchText={(a) => `${a.nombreVisitante} ${a.elemento} ${a.clase}`}
                searchPlaceholder="Buscar actividad…" />
            </Panel>
          </div>
        </details>
      </Card>
    </>
  );
}
