"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Panel } from "@/components/ui/Card";
import { Chip, ChipGroup, MultiChipGroup } from "@/components/ui/Chip";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ActionButton, DetailGrid } from "@/components/ui/Detail";
import { Field, SelectInput, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  DIFICULTADES,
  GUIA_OPTIONS,
  rutasSeed,
} from "@/lib/data/rutas";
import { nextId } from "@/lib/id";
import type { Ruta } from "@/lib/types";
import { useForm, useRows } from "@/lib/useRows";

const emptyRuta: Ruta = {
  id: "",
  nombre: "",
  tipo: "Fija",
  duracionMin: 0,
  mejorHorario: "08:00",
  dificultad: "Baja",
  guias: [],
  itinerario: [],
};

export default function RutasPage() {
  const list = useRows<Ruta>(rutasSeed);
  const form = useForm<Ruta>(emptyRuta);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Ruta | null>(null);
  const [puntoNombre, setPuntoNombre] = useState("");
  const [puntoClase, setPuntoClase] = useState<"Hito" | "Parada">("Hito");

  const [filterTipo, setFilterTipo] = useState("");
  const [filterDificultad, setFilterDificultad] = useState("");

  const rows = list.rows.filter(
    (ruta) =>
      (!filterTipo || ruta.tipo === filterTipo) &&
      (!filterDificultad || ruta.dificultad === filterDificultad),
  );

  function toggleGuia(guia: string) {
    const current = form.values.guias;
    form.set(
      "guias",
      current.includes(guia)
        ? current.filter((item) => item !== guia)
        : [...current, guia],
    );
  }

  function addPunto() {
    const nombre = puntoNombre.trim();
    if (!nombre) return;
    const itinerario = [
      ...form.values.itinerario,
      { id: nextId("PIT"), orden: form.values.itinerario.length + 1, nombre, clase: puntoClase },
    ];
    form.setValues({ ...form.values, itinerario });
    setPuntoNombre("");
  }

  function removePunto(id: string) {
    form.setValues({
      ...form.values,
      itinerario: form.values.itinerario
        .filter((punto) => punto.id !== id)
        .map((punto, index) => ({ ...punto, orden: index + 1 })),
    });
  }

  function save(event: React.FormEvent) {
    event.preventDefault();
    if (!form.values.nombre.trim()) return;
    if (editingId) {
      list.update({ ...form.values, id: editingId });
    } else {
      list.add({ ...form.values, id: nextId("RUT") });
    }
    cancel();
  }

  function cancel() {
    form.reset();
    setEditingId(null);
    setPuntoNombre("");
  }

  function edit(ruta: Ruta) {
    form.load(ruta);
    setEditingId(ruta.id);
    setSelected(null);
  }

  const columns: Column<Ruta>[] = [
    { key: "nombre", header: "Nombre", value: (ruta) => ruta.nombre },
    {
      key: "tipo",
      header: "Tipo",
      value: (ruta) => ruta.tipo,
      cell: (ruta) => <Chip>{ruta.tipo}</Chip>,
    },
    {
      key: "duracionMin",
      header: "Duración",
      value: (ruta) => ruta.duracionMin,
      cell: (ruta) => `${ruta.duracionMin} min`,
    },
    { key: "dificultad", header: "Dificultad", value: (ruta) => ruta.dificultad },
    {
      key: "guias",
      header: "Guías",
      value: (ruta) => ruta.guias.length,
      cell: (ruta) =>
        ruta.guias.length === 0
          ? "—"
          : `${ruta.guias.length} guía${ruta.guias.length === 1 ? "" : "s"}`,
    },
    {
      key: "acciones",
      header: "Acciones",
      sortable: false,
      value: () => "",
      cell: (ruta) => (
        <div className="flex gap-2">
          <ActionButton onClick={() => setSelected(ruta)}>Ver</ActionButton>
          <ActionButton onClick={() => edit(ruta)}>Editar</ActionButton>
          <ActionButton tone="danger" onClick={() => list.remove(ruta.id)}>
            Borrar
          </ActionButton>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Módulo: Ruta turística"
        description="Alta de ruta fija o dinámica, armado del itinerario ordenado y asignación de guías."
      />

      <Card className="p-4">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,330px)_minmax(0,1fr)]">
          <Panel label="Formulario">
            <form onSubmit={save} className="space-y-2.5">
              <Field label="Nombre" htmlFor="ruta-nombre">
                <TextInput
                  id="ruta-nombre"
                  value={form.values.nombre}
                  onChange={(event) => form.set("nombre", event.target.value)}
                  placeholder="Ruta del Cacao – Sucre"
                />
              </Field>

              <Field label="Tipo">
                <ChipGroup
                  ariaLabel="Tipo de ruta"
                  options={["Fija", "Dinámica"] as const}
                  value={form.values.tipo}
                  onChange={(tipo) => form.set("tipo", tipo)}
                />
              </Field>

              <div className="grid grid-cols-2 gap-2">
                <Field label="Duración estimada (min)" htmlFor="ruta-duracion">
                  <TextInput
                    id="ruta-duracion"
                    type="number"
                    min={1}
                    value={form.values.duracionMin || ""}
                    onChange={(event) =>
                      form.set("duracionMin", Number(event.target.value))
                    }
                    placeholder="180"
                  />
                </Field>
                <Field label="Mejor horario de inicio" htmlFor="ruta-horario">
                  <TextInput
                    id="ruta-horario"
                    type="time"
                    value={form.values.mejorHorario}
                    onChange={(event) => form.set("mejorHorario", event.target.value)}
                  />
                </Field>
              </div>

              <Field label="Nivel de dificultad">
                <SelectInput
                  value={form.values.dificultad}
                  onChange={(event) =>
                    form.set("dificultad", event.target.value as Ruta["dificultad"])
                  }
                >
                  {DIFICULTADES.map((dificultad) => (
                    <option key={dificultad} value={dificultad}>
                      {dificultad}
                    </option>
                  ))}
                </SelectInput>
              </Field>

              <Field label="Guía(s) que acompañan">
                <MultiChipGroup
                  ariaLabel="Guías que acompañan la ruta"
                  options={GUIA_OPTIONS}
                  values={form.values.guias}
                  onToggle={toggleGuia}
                />
              </Field>

              <Field label="Itinerario (hitos / paradas en orden)">
                <ol className="space-y-1 text-[11px] text-ink-soft">
                  {form.values.itinerario.length === 0 ? (
                    <li className="text-[10.5px] italic text-muted-soft">
                      Sin puntos todavía.
                    </li>
                  ) : (
                    form.values.itinerario.map((punto) => (
                      <li key={punto.id} className="flex items-center gap-1.5">
                        <span className="text-muted-soft">{punto.orden}.</span>
                        <span className="flex-1">
                          {punto.nombre} <span className="text-muted-soft">({punto.clase})</span>
                        </span>
                        <ActionButton tone="danger" onClick={() => removePunto(punto.id)}>
                          Quitar
                        </ActionButton>
                      </li>
                    ))
                  )}
                </ol>
                <div className="mt-1.5 flex gap-1.5">
                  <TextInput
                    aria-label="Nombre del punto"
                    className="h-7 text-[11px]"
                    value={puntoNombre}
                    onChange={(event) => setPuntoNombre(event.target.value)}
                    placeholder="Nombre del punto"
                  />
                  <SelectInput
                    aria-label="Clase de punto"
                    className="h-7 w-20 text-[11px]"
                    value={puntoClase}
                    onChange={(event) =>
                      setPuntoClase(event.target.value as "Hito" | "Parada")
                    }
                  >
                    <option value="Hito">Hito</option>
                    <option value="Parada">Parada</option>
                  </SelectInput>
                  <Button
                    type="button"
                    variant="secondary"
                    className="h-7 px-2 text-[10px]"
                    onClick={addPunto}
                  >
                    + punto
                  </Button>
                </div>
              </Field>

              <div className="flex gap-2 pt-1">
                <Button type="submit">{editingId ? "Guardar cambios" : "Guardar"}</Button>
                <Button type="button" variant="secondary" onClick={cancel}>
                  Cancelar
                </Button>
              </div>
            </form>
          </Panel>

          <Panel label="Listado">
            <DataTable
              rows={rows}
              rowKey={(ruta) => ruta.id}
              columns={columns}
              searchText={(ruta) => `${ruta.nombre} ${ruta.tipo} ${ruta.dificultad}`}
              searchPlaceholder="Buscar por nombre…"
              pageSize={5}
              hint="Filtro por tipo (fija/dinámica) y dificultad; paginado y orden por columna."
              filters={
                <>
                  <SelectInput
                    aria-label="Filtrar por tipo"
                    className="h-8 w-28 text-[11px]"
                    value={filterTipo}
                    onChange={(event) => setFilterTipo(event.target.value)}
                  >
                    <option value="">Tipo</option>
                    <option value="Fija">Fija</option>
                    <option value="Dinámica">Dinámica</option>
                  </SelectInput>
                  <SelectInput
                    aria-label="Filtrar por dificultad"
                    className="h-8 w-28 text-[11px]"
                    value={filterDificultad}
                    onChange={(event) => setFilterDificultad(event.target.value)}
                  >
                    <option value="">Dificultad</option>
                    {DIFICULTADES.map((dificultad) => (
                      <option key={dificultad} value={dificultad}>
                        {dificultad}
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
          <Panel label={`Ficha de la ruta · ${selected.nombre}`}>
            <DetailGrid
              items={[
                { label: "Tipo", value: <Chip>{selected.tipo}</Chip> },
                { label: "Duración", value: `${selected.duracionMin} min` },
                { label: "Mejor horario", value: selected.mejorHorario },
                { label: "Dificultad", value: selected.dificultad },
                {
                  label: "Guías",
                  value: selected.guias.length === 0 ? "Sin guías" : selected.guias.join(", "),
                },
                {
                  label: "Itinerario",
                  value:
                    selected.itinerario.length === 0
                      ? "Sin puntos"
                      : selected.itinerario
                          .map((punto) => `${punto.orden}. ${punto.nombre} (${punto.clase})`)
                          .join(" · "),
                },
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
