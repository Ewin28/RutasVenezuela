"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Panel } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ActionButton, DetailGrid } from "@/components/ui/Detail";
import { Checkbox, Field, SelectInput, TextArea, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { StarRating, Stars } from "@/components/ui/Stars";
import {
  ELEMENTOS_EVALUABLES,
  evaluacionesSeed,
} from "@/lib/data/evaluaciones";
import { nextId } from "@/lib/id";
import type { Evaluacion } from "@/lib/types";
import { useForm, useRows } from "@/lib/useRows";

const emptyEvaluacion: Evaluacion = {
  id: "",
  codigo: "",
  visitante: "",
  elemento: ELEMENTOS_EVALUABLES[0],
  calificacion: 5,
  seguridad: 5,
  opinion: "",
  verificado: true,
};

export default function EvaluacionesPage() {
  const list = useRows<Evaluacion>(evaluacionesSeed);
  const form = useForm<Evaluacion>(emptyEvaluacion);
  const [selected, setSelected] = useState<Evaluacion | null>(null);
  const [filterElemento, setFilterElemento] = useState("");

  const rows = list.rows.filter(
    (evaluacion) => !filterElemento || evaluacion.elemento === filterElemento,
  );

  function publicar(event: React.FormEvent) {
    event.preventDefault();
    if (!form.values.codigo.trim() || !form.values.visitante.trim()) return;
    list.add({ ...form.values, id: nextId("EVA"), verificado: true });
    form.reset();
  }

  const columns: Column<Evaluacion>[] = [
    { key: "codigo", header: "Código", value: (evaluacion) => evaluacion.codigo },
    { key: "visitante", header: "Visitante", value: (evaluacion) => evaluacion.visitante },
    { key: "elemento", header: "Elemento", value: (evaluacion) => evaluacion.elemento },
    {
      key: "calificacion",
      header: "Calif.",
      value: (evaluacion) => evaluacion.calificacion,
      cell: (evaluacion) => <Stars value={evaluacion.calificacion} />,
    },
    {
      key: "seguridad",
      header: "Seguridad",
      value: (evaluacion) => evaluacion.seguridad,
      cell: (evaluacion) => <Stars value={evaluacion.seguridad} />,
    },
    {
      key: "verificado",
      header: "Verificado",
      value: (evaluacion) => (evaluacion.verificado ? "Sí" : "No"),
    },
    {
      key: "acciones",
      header: "Acciones",
      sortable: false,
      value: () => "",
      cell: (evaluacion) => (
        <div className="flex gap-2">
          <ActionButton onClick={() => setSelected(evaluacion)}>Ver</ActionButton>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Módulo: Evaluación"
        description="Calificación y comentario del visitante, habilitado solo tras un recorrido o visita verificada."
        hint="Solo disponible si el sistema confirma recorrido completado o visita registrada al elemento (R43, R44, R45)."
      />

      <Card className="p-4">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
          <Panel label="Formulario">
            <form onSubmit={publicar} className="space-y-2.5">
              <Field label="Código" htmlFor="eva-codigo">
                <TextInput
                  id="eva-codigo"
                  value={form.values.codigo}
                  onChange={(event) => form.set("codigo", event.target.value)}
                  placeholder="EV-5521"
                />
              </Field>

              <Field label="Visitante" htmlFor="eva-visitante">
                <TextInput
                  id="eva-visitante"
                  value={form.values.visitante}
                  onChange={(event) => form.set("visitante", event.target.value)}
                  placeholder="J. Pérez"
                />
              </Field>

              <Field label="Elemento evaluado" htmlFor="eva-elemento">
                <SelectInput
                  id="eva-elemento"
                  value={form.values.elemento}
                  onChange={(event) => form.set("elemento", event.target.value)}
                >
                  {ELEMENTOS_EVALUABLES.map((elemento) => (
                    <option key={elemento} value={elemento}>
                      {elemento}
                    </option>
                  ))}
                </SelectInput>
              </Field>

              <Field label="Calificación">
                <StarRating
                  label="Calificación del 1 al 5"
                  value={form.values.calificacion}
                  onChange={(calificacion) => form.set("calificacion", calificacion)}
                />
              </Field>

              <Field label="Índice de seguridad">
                <StarRating
                  label="Índice de seguridad del 1 al 5"
                  value={form.values.seguridad}
                  onChange={(seguridad) => form.set("seguridad", seguridad)}
                />
              </Field>

              <Field label="Opinión" htmlFor="eva-opinion">
                <TextArea
                  id="eva-opinion"
                  value={form.values.opinion}
                  onChange={(event) => form.set("opinion", event.target.value)}
                  placeholder="Comentario del visitante"
                />
              </Field>

              <Field label="Verificado">
                <Checkbox
                  label="verdadero (automático)"
                  checked
                  disabled
                  readOnly
                />
              </Field>

              <div className="pt-1">
                <Button type="submit">Publicar evaluación</Button>
              </div>
            </form>
          </Panel>

          <Panel label="Listado">
            <DataTable
              rows={rows}
              rowKey={(evaluacion) => evaluacion.id}
              columns={columns}
              searchText={(evaluacion) =>
                `${evaluacion.codigo} ${evaluacion.visitante} ${evaluacion.elemento}`
              }
              searchPlaceholder="Buscar por código, visitante o elemento…"
              pageSize={5}
              hint="Solo se listan evaluaciones verificadas; el índice de seguridad alimenta el reporte R-06."
              filters={
                <SelectInput
                  aria-label="Filtrar por elemento"
                  className="h-8 w-52 text-[11px]"
                  value={filterElemento}
                  onChange={(event) => setFilterElemento(event.target.value)}
                >
                  <option value="">Elemento evaluado</option>
                  {ELEMENTOS_EVALUABLES.map((elemento) => (
                    <option key={elemento} value={elemento}>
                      {elemento}
                    </option>
                  ))}
                </SelectInput>
              }
            />
          </Panel>
        </div>
      </Card>

      {selected ? (
        <Card className="mt-4 p-4">
          <Panel label={`Evaluación · ${selected.codigo}`}>
            <DetailGrid
              items={[
                { label: "Visitante", value: selected.visitante },
                { label: "Elemento evaluado", value: selected.elemento },
                { label: "Calificación", value: <Stars value={selected.calificacion} /> },
                { label: "Índice de seguridad", value: <Stars value={selected.seguridad} /> },
                { label: "Verificado", value: <Chip tone="success">Sí</Chip> },
                { label: "Opinión", value: selected.opinion },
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
