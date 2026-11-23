"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Panel } from "@/components/ui/Card";
import { ChipGroup, StateChip } from "@/components/ui/Chip";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ActionButton, DetailGrid } from "@/components/ui/Detail";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  ESTADOS_INCIDENCIA,
  SEVERIDADES,
  incidenciasSeed,
} from "@/lib/data/incidencias";
import { formatDate } from "@/lib/format";
import { nextId } from "@/lib/id";
import type { Incidencia } from "@/lib/types";
import { useForm, useRows } from "@/lib/useRows";

const emptyIncidencia: Incidencia = {
  id: "",
  numero: "",
  narrativa: "",
  elemento: "",
  severidad: "Bajo",
  estado: "Preliminar",
  detectada: "",
  fechaEstimada: "",
  prorroga: "",
  justificacion: "",
};

export default function IncidenciasPage() {
  const list = useRows<Incidencia>(incidenciasSeed);
  const form = useForm<Incidencia>(emptyIncidencia);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Incidencia | null>(null);

  const [filterSeveridad, setFilterSeveridad] = useState("");
  const [filterEstado, setFilterEstado] = useState("");

  const rows = list.rows.filter(
    (incidencia) =>
      (!filterSeveridad || incidencia.severidad === filterSeveridad) &&
      (!filterEstado || incidencia.estado === filterEstado),
  );

  function save(event: React.FormEvent) {
    event.preventDefault();
    if (!form.values.numero.trim() || !form.values.elemento.trim()) return;
    if (editingId) {
      list.update({ ...form.values, id: editingId });
    } else {
      list.add({ ...form.values, id: nextId("INC") });
    }
    cancel();
  }

  function cancel() {
    form.reset();
    setEditingId(null);
  }

  function edit(incidencia: Incidencia) {
    form.load(incidencia);
    setEditingId(incidencia.id);
    setSelected(null);
  }

  function confirmar(id: string) {
    list.patch(id, { estado: "Activa" });
  }

  function cerrar(id: string) {
    list.patch(id, { estado: "Resuelta" });
  }

  const columns: Column<Incidencia>[] = [
    { key: "numero", header: "N.º", value: (incidencia) => incidencia.numero },
    { key: "elemento", header: "Elemento", value: (incidencia) => incidencia.elemento },
    {
      key: "severidad",
      header: "Severidad",
      value: (incidencia) => incidencia.severidad,
      cell: (incidencia) => <StateChip value={incidencia.severidad} />,
    },
    {
      key: "estado",
      header: "Estado",
      value: (incidencia) => incidencia.estado,
      cell: (incidencia) => <StateChip value={incidencia.estado} />,
    },
    {
      key: "detectada",
      header: "Detectada",
      value: (incidencia) => incidencia.detectada,
      cell: (incidencia) => formatDate(incidencia.detectada),
    },
    {
      key: "acciones",
      header: "Acciones",
      sortable: false,
      value: () => "",
      cell: (incidencia) => (
        <div className="flex gap-2">
          <ActionButton onClick={() => setSelected(incidencia)}>Ver</ActionButton>
          <ActionButton onClick={() => confirmar(incidencia.id)}>Confirmar</ActionButton>
          <ActionButton tone="danger" onClick={() => cerrar(incidencia.id)}>
            Cerrar
          </ActionButton>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Módulo: Incidencia"
        description="Registro y seguimiento de severidad y estado; la confirmación y el cierre están reservados al funcionario institucional."
        hint="Confirmar y Cerrar exigen el rol Institución (SEG-01). El estado inicial de un reporte de visitante o guía es Preliminar (R36)."
      />

      <Card className="p-4">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
          <Panel label="Formulario">
            <form onSubmit={save} className="space-y-2.5">
              <Field label="N.º de reporte" htmlFor="inc-numero">
                <TextInput
                  id="inc-numero"
                  value={form.values.numero}
                  onChange={(event) => form.set("numero", event.target.value)}
                  placeholder="RPT-0231"
                />
              </Field>

              <Field label="Narrativa" htmlFor="inc-narrativa">
                <TextArea
                  id="inc-narrativa"
                  value={form.values.narrativa}
                  onChange={(event) => form.set("narrativa", event.target.value)}
                  placeholder="Descripción del problema observado"
                />
              </Field>

              <Field label="Elemento afectado" htmlFor="inc-elemento">
                <TextInput
                  id="inc-elemento"
                  value={form.values.elemento}
                  onChange={(event) => form.set("elemento", event.target.value)}
                  placeholder="Vía El Ávila"
                />
              </Field>

              <Field label="Severidad">
                <ChipGroup
                  ariaLabel="Severidad de la incidencia"
                  options={SEVERIDADES}
                  value={form.values.severidad}
                  onChange={(severidad) => form.set("severidad", severidad)}
                />
              </Field>

              <Field label="Estado">
                <ChipGroup
                  ariaLabel="Estado de la incidencia"
                  options={ESTADOS_INCIDENCIA}
                  value={form.values.estado}
                  onChange={(estado) => form.set("estado", estado)}
                />
              </Field>

              <Field label="Fecha estimada de resolución" htmlFor="inc-fecha">
                <TextInput
                  id="inc-fecha"
                  type="date"
                  value={form.values.fechaEstimada}
                  onChange={(event) => form.set("fechaEstimada", event.target.value)}
                />
              </Field>

              <Field label="Prórroga (fecha + justificación)">
                <div className="space-y-1.5">
                  <TextInput
                    aria-label="Fecha de prórroga"
                    type="date"
                    value={form.values.prorroga}
                    onChange={(event) => form.set("prorroga", event.target.value)}
                  />
                  <TextInput
                    aria-label="Justificación de la prórroga"
                    value={form.values.justificacion}
                    onChange={(event) => form.set("justificacion", event.target.value)}
                    placeholder="Motivo de la prórroga"
                  />
                </div>
              </Field>

              <div className="flex flex-wrap gap-2 pt-1">
                <Button type="submit">{editingId ? "Guardar cambios" : "Guardar"}</Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={!editingId}
                  title="Reservado al funcionario institucional"
                  onClick={() => editingId && confirmar(editingId)}
                >
                  Confirmar (institución)
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={!editingId}
                  title="Reservado al funcionario institucional"
                  onClick={() => editingId && cerrar(editingId)}
                >
                  Cerrar (institución)
                </Button>
                <Button type="button" variant="secondary" onClick={cancel}>
                  Cancelar
                </Button>
              </div>
            </form>
          </Panel>

          <Panel label="Listado">
            <DataTable
              rows={rows}
              rowKey={(incidencia) => incidencia.id}
              columns={columns}
              searchText={(incidencia) =>
                `${incidencia.numero} ${incidencia.elemento} ${incidencia.narrativa}`
              }
              searchPlaceholder="Buscar por N.º o elemento…"
              pageSize={5}
              hint="Filtro por severidad, estado y elemento afectado. Solo un funcionario institucional usa los botones Confirmar/Cerrar."
              filters={
                <>
                  <SelectInput
                    aria-label="Filtrar por severidad"
                    className="h-8 w-28 text-[11px]"
                    value={filterSeveridad}
                    onChange={(event) => setFilterSeveridad(event.target.value)}
                  >
                    <option value="">Severidad</option>
                    {SEVERIDADES.map((severidad) => (
                      <option key={severidad} value={severidad}>
                        {severidad}
                      </option>
                    ))}
                  </SelectInput>
                  <SelectInput
                    aria-label="Filtrar por estado"
                    className="h-8 w-28 text-[11px]"
                    value={filterEstado}
                    onChange={(event) => setFilterEstado(event.target.value)}
                  >
                    <option value="">Estado</option>
                    {ESTADOS_INCIDENCIA.map((estado) => (
                      <option key={estado} value={estado}>
                        {estado}
                      </option>
                    ))}
                  </SelectInput>
                </>
              }
            />
          </Panel>
        </div>
      </Card>

      {selected ? (
        <Card className="mt-4 p-4">
          <Panel label={`Seguimiento · ${selected.numero}`}>
            <DetailGrid
              items={[
                { label: "Elemento afectado", value: selected.elemento },
                { label: "Severidad", value: <StateChip value={selected.severidad} /> },
                { label: "Estado", value: <StateChip value={selected.estado} /> },
                { label: "Detectada", value: formatDate(selected.detectada) },
                { label: "Resolución estimada", value: formatDate(selected.fechaEstimada) },
                { label: "Prórroga", value: formatDate(selected.prorroga) },
                { label: "Justificación", value: selected.justificacion },
                { label: "Narrativa", value: selected.narrativa },
              ]}
            />
            <div className="mt-3 flex gap-2 border-t border-line pt-2">
              <Button variant="secondary" onClick={() => setSelected(null)}>
                Cerrar ficha
              </Button>
            </div>
          </Panel>
        </Card>
      ) : null}
    </div>
  );
}
