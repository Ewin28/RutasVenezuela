"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Panel } from "@/components/ui/Card";
import { MultiChipGroup, StateChip } from "@/components/ui/Chip";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ActionButton, DetailGrid } from "@/components/ui/Detail";
import { Checkbox, Field, SelectInput, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { Stars } from "@/components/ui/Stars";
import { DIAS, ESTADOS_HITO } from "@/lib/data/hitos";
import { nextId } from "@/lib/id";
import type { Hito } from "@/lib/types";
import { useCatalogos } from "@/lib/useCatalogos";
import { useHitos } from "@/lib/useHitos";
import { useForm } from "@/lib/useRows";

const emptyHito: Hito = {
  id: "",
  nombre: "",
  parroquia: "Catedral",
  municipio: "Libertador",
  nombreEstado: "Distrito Capital",
  estado: "disponible",
  categorias: [],
  calificacionPromedio: null,
  libreAcceso: true,
  latitud: "",
  longitud: "",
  elevacion: "",
  horarios: [],
};

export default function HitosPage() {
  const list = useHitos();
  const { catalogos, source: catalogosSource } = useCatalogos();
  const form = useForm<Hito>(emptyHito);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Hito | null>(null);

  const [filterParroquia, setFilterParroquia] = useState("");
  const [filterEstado, setFilterEstado] = useState("");
  const [filterCategoria, setFilterCategoria] = useState("");

  const rows = list.rows.filter(
    (hito) =>
      (!filterParroquia || hito.parroquia === filterParroquia) &&
      (!filterEstado || hito.estado === filterEstado) &&
      (!filterCategoria || hito.categorias.includes(filterCategoria)),
  );

  const municipios = catalogos.municipios.filter(
    (municipio) => municipio.nombreEstado === form.values.nombreEstado,
  );
  const parroquias = catalogos.parroquias.filter(
    (parroquia) =>
      parroquia.nombreMunicipio === form.values.municipio &&
      parroquia.nombreEstado === form.values.nombreEstado,
  );

  const sourceLabel =
    list.source === "db"
      ? "PostgreSQL"
      : list.source === "seed"
        ? "datos de ejemplo"
        : "cargando…";

  function toggleCategoria(categoria: string) {
    const current = form.values.categorias;
    form.set(
      "categorias",
      current.includes(categoria)
        ? current.filter((item) => item !== categoria)
        : [...current, categoria],
    );
  }

  function changeEstadoGeografico(nombreEstado: string) {
    const municipio =
      catalogos.municipios.find((item) => item.nombreEstado === nombreEstado)
        ?.nombreMunicipio ?? "";
    const parroquia =
      catalogos.parroquias.find(
        (item) =>
          item.nombreMunicipio === municipio && item.nombreEstado === nombreEstado,
      )?.nombreParroquia ?? "";
    form.setValues({ ...form.values, nombreEstado, municipio, parroquia });
  }

  function changeMunicipio(nombreMunicipio: string) {
    const parroquia =
      catalogos.parroquias.find(
        (item) =>
          item.nombreMunicipio === nombreMunicipio &&
          item.nombreEstado === form.values.nombreEstado,
      )?.nombreParroquia ?? "";
    form.setValues({ ...form.values, municipio: nombreMunicipio, parroquia });
  }

  function changeParroquia(nombreParroquia: string) {
    const registro =
      catalogos.parroquias.find(
        (item) =>
          item.nombreParroquia === nombreParroquia &&
          item.nombreMunicipio === form.values.municipio &&
          item.nombreEstado === form.values.nombreEstado,
      ) ?? catalogos.parroquias.find((item) => item.nombreParroquia === nombreParroquia);
    form.setValues({
      ...form.values,
      parroquia: nombreParroquia,
      municipio: registro?.nombreMunicipio ?? form.values.municipio,
      nombreEstado: registro?.nombreEstado ?? form.values.nombreEstado,
    });
  }

  function addHorario() {
    form.setValues({
      ...form.values,
      libreAcceso: false,
      horarios: [
        ...form.values.horarios,
        { id: nextId("HOR"), dia: "Lunes", apertura: "09:00", cierre: "17:00" },
      ],
    });
  }

  function removeHorario(id: string) {
    const horarios = form.values.horarios.filter((horario) => horario.id !== id);
    form.setValues({
      ...form.values,
      libreAcceso: horarios.length === 0,
      horarios,
    });
  }

  function patchHorario(id: string, changes: Partial<Hito["horarios"][number]>) {
    form.setValues({
      ...form.values,
      horarios: form.values.horarios.map((horario) =>
        horario.id === id ? { ...horario, ...changes } : horario,
      ),
    });
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!form.values.nombre.trim() || !form.values.parroquia) return;

    const registro: Hito = {
      ...form.values,
      id: editingId ?? "",
      libreAcceso: form.values.horarios.length === 0,
    };

    const resultado = editingId
      ? await list.update(registro)
      : await list.add(registro);

    if (resultado.ok) cancel();
  }

  function cancel() {
    form.reset();
    setEditingId(null);
  }

  function edit(hito: Hito) {
    form.load(hito);
    setEditingId(hito.id);
    setSelected(null);
  }

  const columns: Column<Hito>[] = [
    { key: "nombre", header: "Nombre", value: (hito) => hito.nombre },
    { key: "parroquia", header: "Parroquia", value: (hito) => hito.parroquia },
    {
      key: "estado",
      header: "Estado",
      value: (hito) => hito.estado,
      cell: (hito) => <StateChip value={hito.estado} />,
    },
    {
      key: "categorias",
      header: "Categorías",
      value: (hito) => hito.categorias.join(", "),
    },
    {
      key: "calificacionPromedio",
      header: "Calif. prom.",
      value: (hito) => hito.calificacionPromedio ?? 0,
      cell: (hito) =>
        hito.calificacionPromedio === null ? (
          <span className="text-[10.5px] text-muted-soft" title="Sin evaluaciones registradas">
            —
          </span>
        ) : (
          <Stars value={hito.calificacionPromedio} />
        ),
    },
    {
      key: "acciones",
      header: "Acciones",
      sortable: false,
      value: () => "",
      cell: (hito) => (
        <div className="flex gap-2">
          <ActionButton onClick={() => setSelected(hito)}>Ver</ActionButton>
          <ActionButton onClick={() => edit(hito)} disabled={!list.canWrite}>
            Editar
          </ActionButton>
          <ActionButton
            tone="danger"
            disabled={!list.canWrite}
            onClick={() => void list.remove(hito.id)}
          >
            Borrar
          </ActionButton>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Módulo: Hito turístico"
        description="Formulario de alta y edición con ubicación, horario y categorías; listado con búsqueda, filtros y paginado. Este módulo ya persiste en PostgreSQL."
      />

      {list.source === "seed" ? (
        <div className="mb-4 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-[11.5px] leading-relaxed text-amber-900">
          <p className="font-semibold">Vista previa sin base de datos</p>
          <p className="mt-1">
            La API no pudo leer PostgreSQL, así que el listado muestra datos de
            ejemplo y las acciones de escritura están deshabilitadas.
          </p>
          {list.error ? (
            <p className="mt-1 font-mono text-[10.5px] opacity-80">{list.error}</p>
          ) : null}
          <p className="mt-1">
            Configurá <code>DATABASE_URL</code> en <code>.env.local</code> y aplicá
            los scripts de <code>db/</code> para habilitar alta, edición y borrado.
          </p>
        </div>
      ) : null}

      {list.source !== "seed" && list.error ? (
        <div className="mb-4 rounded-md border border-rose-300 bg-rose-50 px-4 py-3 text-[11.5px] leading-relaxed text-rose-900">
          <p className="font-semibold">La operación no se pudo completar</p>
          <p className="mt-1 font-mono text-[10.5px]">{list.error}</p>
        </div>
      ) : null}

      <Card className="p-4">
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,330px)_minmax(0,1fr)]">
          <Panel label="Formulario">
            <form onSubmit={save} className="space-y-2.5">
              <Field label="Nombre" htmlFor="hito-nombre">
                <TextInput
                  id="hito-nombre"
                  value={form.values.nombre}
                  onChange={(event) => form.set("nombre", event.target.value)}
                  placeholder="Plaza Bolívar"
                />
              </Field>

              <Field label="Estado / Municipio / Parroquia">
                <div className="space-y-1.5">
                  <SelectInput
                    aria-label="Estado geográfico"
                    value={form.values.nombreEstado}
                    onChange={(event) => changeEstadoGeografico(event.target.value)}
                  >
                    {catalogos.estados.map((estado) => (
                      <option key={estado} value={estado}>
                        {estado}
                      </option>
                    ))}
                  </SelectInput>
                  <SelectInput
                    aria-label="Municipio"
                    value={form.values.municipio}
                    onChange={(event) => changeMunicipio(event.target.value)}
                  >
                    {municipios.map((municipio) => (
                      <option key={municipio.nombreMunicipio} value={municipio.nombreMunicipio}>
                        {municipio.nombreMunicipio}
                      </option>
                    ))}
                  </SelectInput>
                  <SelectInput
                    aria-label="Parroquia"
                    value={form.values.parroquia}
                    onChange={(event) => changeParroquia(event.target.value)}
                  >
                    {parroquias.map((parroquia) => (
                      <option key={parroquia.nombreParroquia} value={parroquia.nombreParroquia}>
                        {parroquia.nombreParroquia}
                      </option>
                    ))}
                  </SelectInput>
                </div>
              </Field>

              <Field label="Estado operativo">
                <SelectInput
                  value={form.values.estado}
                  onChange={(event) =>
                    form.set("estado", event.target.value as Hito["estado"])
                  }
                >
                  {ESTADOS_HITO.map((estado) => (
                    <option key={estado} value={estado}>
                      {estado}
                    </option>
                  ))}
                </SelectInput>
              </Field>

              <Field label="Libre acceso (R03)">
                <Checkbox
                  label={
                    form.values.horarios.length === 0
                      ? "Sí — el hito no tiene horarios"
                      : "No — el hito tiene horarios"
                  }
                  checked={form.values.horarios.length === 0}
                  disabled
                  readOnly
                />
              </Field>

              <Field label="Latitud / Longitud / Elevación">
                <div className="grid grid-cols-3 gap-1.5">
                  <TextInput
                    aria-label="Latitud"
                    value={form.values.latitud}
                    onChange={(event) => form.set("latitud", event.target.value)}
                    placeholder="10.5061"
                  />
                  <TextInput
                    aria-label="Longitud"
                    value={form.values.longitud}
                    onChange={(event) => form.set("longitud", event.target.value)}
                    placeholder="-66.9147"
                  />
                  <TextInput
                    aria-label="Elevación"
                    value={form.values.elevacion}
                    onChange={(event) => form.set("elevacion", event.target.value)}
                    placeholder="886"
                  />
                </div>
              </Field>

              <Field label="Categorías">
                <MultiChipGroup
                  ariaLabel="Categorías del hito"
                  options={catalogos.categorias}
                  values={form.values.categorias}
                  onToggle={toggleCategoria}
                />
              </Field>

              <Field label="Horario (día, apertura, cierre)">
                {form.values.horarios.length > 0 ? (
                  <table className="w-full text-[11px]">
                    <thead>
                      <tr className="text-[9px] uppercase tracking-[0.08em] text-muted">
                        <th className="pb-1 text-left font-semibold">Día</th>
                        <th className="pb-1 text-left font-semibold">Apertura</th>
                        <th className="pb-1 text-left font-semibold">Cierre</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {form.values.horarios.map((horario) => (
                        <tr key={horario.id}>
                          <td className="pr-1">
                            <SelectInput
                              aria-label="Día"
                              className="h-7 text-[11px]"
                              value={horario.dia}
                              onChange={(event) =>
                                patchHorario(horario.id, { dia: event.target.value })
                              }
                            >
                              {DIAS.map((dia) => (
                                <option key={dia} value={dia}>
                                  {dia}
                                </option>
                              ))}
                            </SelectInput>
                          </td>
                          <td className="pr-1">
                            <TextInput
                              aria-label="Apertura"
                              type="time"
                              className="h-7 text-[11px]"
                              value={horario.apertura}
                              onChange={(event) =>
                                patchHorario(horario.id, { apertura: event.target.value })
                              }
                            />
                          </td>
                          <td className="pr-1">
                            <TextInput
                              aria-label="Cierre"
                              type="time"
                              className="h-7 text-[11px]"
                              value={horario.cierre}
                              onChange={(event) =>
                                patchHorario(horario.id, { cierre: event.target.value })
                              }
                            />
                          </td>
                          <td>
                            <ActionButton
                              tone="danger"
                              onClick={() => removeHorario(horario.id)}
                            >
                              Quitar
                            </ActionButton>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : null}
                <Button
                  type="button"
                  variant="secondary"
                  className="mt-1.5 h-6 px-2 text-[10px]"
                  onClick={addHorario}
                >
                  + agregar fila
                </Button>
              </Field>

              <div className="flex gap-2 pt-1">
                <Button type="submit" disabled={!list.canWrite}>
                  {editingId ? "Guardar cambios" : "Guardar"}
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
              rowKey={(hito) => hito.id}
              columns={columns}
              searchText={(hito) =>
                `${hito.nombre} ${hito.parroquia} ${hito.categorias.join(" ")}`
              }
              searchPlaceholder="Buscar por nombre…"
              pageSize={5}
              hint={`Base: ${sourceLabel}${
                catalogosSource === "fallback" ? " (catálogos de respaldo)" : ""
              } · ${rows.length} fila(s). Buscador, filtro por parroquia / categoría / estado y paginado.`}
              filters={
                <>
                  <SelectInput
                    aria-label="Filtrar por parroquia"
                    className="h-8 w-32 text-[11px]"
                    value={filterParroquia}
                    onChange={(event) => setFilterParroquia(event.target.value)}
                  >
                    <option value="">Parroquia</option>
                    {catalogos.parroquias.map((parroquia) => (
                      <option
                        key={`${parroquia.nombreEstado}-${parroquia.nombreMunicipio}-${parroquia.nombreParroquia}`}
                        value={parroquia.nombreParroquia}
                      >
                        {parroquia.nombreParroquia}
                      </option>
                    ))}
                  </SelectInput>
                  <SelectInput
                    aria-label="Filtrar por estado"
                    className="h-8 w-36 text-[11px]"
                    value={filterEstado}
                    onChange={(event) => setFilterEstado(event.target.value)}
                  >
                    <option value="">Estado</option>
                    {ESTADOS_HITO.map((estado) => (
                      <option key={estado} value={estado}>
                        {estado}
                      </option>
                    ))}
                  </SelectInput>
                  <SelectInput
                    aria-label="Filtrar por categoría"
                    className="h-8 w-32 text-[11px]"
                    value={filterCategoria}
                    onChange={(event) => setFilterCategoria(event.target.value)}
                  >
                    <option value="">Categoría</option>
                    {catalogos.categorias.map((categoria) => (
                      <option key={categoria} value={categoria}>
                        {categoria}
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
          <Panel label={`Ficha del hito · ${selected.nombre}`}>
            <DetailGrid
              items={[
                {
                  label: "Ubicación",
                  value: `${selected.parroquia}, ${selected.municipio}, ${selected.nombreEstado}`,
                },
                {
                  label: "Estado operativo",
                  value: <StateChip value={selected.estado} />,
                },
                { label: "Categorías", value: selected.categorias.join(", ") },
                {
                  label: "Calificación promedio",
                  value:
                    selected.calificacionPromedio === null ? (
                      "Sin evaluaciones registradas"
                    ) : (
                      <Stars value={selected.calificacionPromedio} />
                    ),
                },
                { label: "Libre acceso", value: selected.libreAcceso ? "Sí" : "No" },
                {
                  label: "Coordenadas",
                  value: `${selected.latitud}, ${selected.longitud}${
                    selected.elevacion ? ` · ${selected.elevacion} m` : ""
                  }`,
                },
                {
                  label: "Horarios",
                  value:
                    selected.horarios.length === 0
                      ? "Libre acceso"
                      : selected.horarios
                          .map(
                            (horario) =>
                              `${horario.dia} ${horario.apertura}–${horario.cierre}`,
                          )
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
