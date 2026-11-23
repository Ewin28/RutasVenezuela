"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Panel } from "@/components/ui/Card";
import { ChipGroup, StateChip } from "@/components/ui/Chip";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ActionButton, DetailGrid } from "@/components/ui/Detail";
import { Field, SelectInput, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  ESTADOS_CREDENCIAL,
  EXPERIENCIAS,
  credencialesSeed,
} from "@/lib/data/credenciales";
import { formatBs } from "@/lib/format";
import { nextId } from "@/lib/id";
import type { Credencial } from "@/lib/types";
import { useForm, useRows } from "@/lib/useRows";

const emptyCredencial: Credencial = {
  id: "",
  codigo: "",
  visitante: "",
  experiencia: EXPERIENCIAS[0],
  fechaHoraVisita: "",
  monto: 0,
  beneficiarios: 1,
  estado: "Emitido",
};

export default function CredencialesPage() {
  const list = useRows<Credencial>(credencialesSeed);
  const form = useForm<Credencial>(emptyCredencial);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Credencial | null>(null);

  const [filterEstado, setFilterEstado] = useState("");
  const [filterExperiencia, setFilterExperiencia] = useState("");

  const rows = list.rows.filter(
    (credencial) =>
      (!filterEstado || credencial.estado === filterEstado) &&
      (!filterExperiencia || credencial.experiencia === filterExperiencia),
  );

  function emitir(event: React.FormEvent) {
    event.preventDefault();
    if (!form.values.codigo.trim() || !form.values.visitante.trim()) return;
    const record: Credencial = {
      ...form.values,
      estado: "Emitido",
    };
    if (editingId) {
      list.update({ ...record, id: editingId });
    } else {
      list.add({ ...record, id: nextId("CRE") });
    }
    cancel();
  }

  function cancel() {
    form.reset();
    setEditingId(null);
  }

  function edit(credencial: Credencial) {
    form.load(credencial);
    setEditingId(credencial.id);
    setSelected(null);
  }

  const columns: Column<Credencial>[] = [
    { key: "codigo", header: "Código", value: (credencial) => credencial.codigo },
    { key: "visitante", header: "Visitante", value: (credencial) => credencial.visitante },
    {
      key: "experiencia",
      header: "Experiencia",
      value: (credencial) => credencial.experiencia,
    },
    {
      key: "estado",
      header: "Estado",
      value: (credencial) => credencial.estado,
      cell: (credencial) => <StateChip value={credencial.estado} />,
    },
    {
      key: "monto",
      header: "Monto",
      value: (credencial) => credencial.monto,
      align: "right",
      cell: (credencial) => formatBs(credencial.monto),
    },
    {
      key: "acciones",
      header: "Acciones",
      sortable: false,
      value: () => "",
      cell: (credencial) => (
        <div className="flex gap-2">
          <ActionButton onClick={() => setSelected(credencial)}>Ver</ActionButton>
          <ActionButton
            onClick={() => list.patch(credencial.id, { estado: "Canjeado" })}
          >
            Canjear
          </ActionButton>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Módulo: Credencial digital"
        description="Emisión y canje de credenciales, con estado emitido, canjeado, cancelado o vencido."
        hint="Al canjear, el validador (comercio o guía) confirma código y hora dentro del horario del hito (R30, R31)."
      />

      <Card className="p-4">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
          <Panel label="Formulario">
            <form onSubmit={emitir} className="space-y-2.5">
              <Field label="Código" htmlFor="cre-codigo">
                <TextInput
                  id="cre-codigo"
                  value={form.values.codigo}
                  onChange={(event) => form.set("codigo", event.target.value)}
                  placeholder="CR-88421"
                />
              </Field>

              <Field label="Visitante" htmlFor="cre-visitante">
                <TextInput
                  id="cre-visitante"
                  value={form.values.visitante}
                  onChange={(event) => form.set("visitante", event.target.value)}
                  placeholder="J. Pérez"
                />
              </Field>

              <Field label="Experiencia" htmlFor="cre-experiencia">
                <SelectInput
                  id="cre-experiencia"
                  value={form.values.experiencia}
                  onChange={(event) => form.set("experiencia", event.target.value)}
                >
                  {EXPERIENCIAS.map((experiencia) => (
                    <option key={experiencia} value={experiencia}>
                      {experiencia}
                    </option>
                  ))}
                </SelectInput>
              </Field>

              <Field label="Fecha-hora de visita" htmlFor="cre-fecha">
                <TextInput
                  id="cre-fecha"
                  type="datetime-local"
                  value={form.values.fechaHoraVisita}
                  onChange={(event) => form.set("fechaHoraVisita", event.target.value)}
                />
              </Field>

              <div className="grid grid-cols-2 gap-2">
                <Field label="Monto" htmlFor="cre-monto">
                  <TextInput
                    id="cre-monto"
                    type="number"
                    min={0}
                    value={form.values.monto || ""}
                    onChange={(event) => form.set("monto", Number(event.target.value))}
                    placeholder="450"
                  />
                </Field>
                <Field label="Beneficiarios" htmlFor="cre-beneficiarios">
                  <TextInput
                    id="cre-beneficiarios"
                    type="number"
                    min={1}
                    value={form.values.beneficiarios || ""}
                    onChange={(event) =>
                      form.set("beneficiarios", Number(event.target.value))
                    }
                    placeholder="1"
                  />
                </Field>
              </div>

              <Field label="Estado">
                <ChipGroup
                  ariaLabel="Estado de la credencial"
                  options={ESTADOS_CREDENCIAL}
                  value={form.values.estado}
                  onChange={(estado) => form.set("estado", estado)}
                />
              </Field>

              <div className="flex flex-wrap gap-2 pt-1">
                <Button type="submit">Emitir</Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={!editingId}
                  title="El validador confirma el canje"
                  onClick={() => editingId && list.patch(editingId, { estado: "Canjeado" })}
                >
                  Canjear (validador)
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={!editingId}
                  onClick={() => editingId && list.patch(editingId, { estado: "Cancelado" })}
                >
                  Cancelar credencial
                </Button>
                <Button type="button" variant="secondary" onClick={cancel}>
                  Limpiar
                </Button>
              </div>
            </form>
          </Panel>

          <Panel label="Listado">
            <DataTable
              rows={rows}
              rowKey={(credencial) => credencial.id}
              columns={columns}
              searchText={(credencial) =>
                `${credencial.codigo} ${credencial.visitante} ${credencial.experiencia}`
              }
              searchPlaceholder="Buscar por código o visitante…"
              pageSize={5}
              hint="Filtro por estado y experiencia; el canje registra validador y fecha-hora."
              filters={
                <>
                  <SelectInput
                    aria-label="Filtrar por estado"
                    className="h-8 w-28 text-[11px]"
                    value={filterEstado}
                    onChange={(event) => setFilterEstado(event.target.value)}
                  >
                    <option value="">Estado</option>
                    {ESTADOS_CREDENCIAL.map((estado) => (
                      <option key={estado} value={estado}>
                        {estado}
                      </option>
                    ))}
                  </SelectInput>
                  <SelectInput
                    aria-label="Filtrar por experiencia"
                    className="h-8 w-48 text-[11px]"
                    value={filterExperiencia}
                    onChange={(event) => setFilterExperiencia(event.target.value)}
                  >
                    <option value="">Experiencia</option>
                    {EXPERIENCIAS.map((experiencia) => (
                      <option key={experiencia} value={experiencia}>
                        {experiencia}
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
          <Panel label={`Credencial · ${selected.codigo}`}>
            <DetailGrid
              items={[
                { label: "Visitante", value: selected.visitante },
                { label: "Experiencia", value: selected.experiencia },
                { label: "Estado", value: <StateChip value={selected.estado} /> },
                {
                  label: "Fecha-hora de visita",
                  value: selected.fechaHoraVisita.replace("T", " "),
                },
                { label: "Monto", value: formatBs(selected.monto) },
                { label: "Beneficiarios", value: selected.beneficiarios },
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
