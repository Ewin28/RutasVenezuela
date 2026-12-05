"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Hint, Panel } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ActionButton } from "@/components/ui/Detail";
import { EstadoCarga } from "@/components/ui/EstadoCarga";
import { Field, SelectInput, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { useForm } from "@/lib/useRows";
import { useTerritorio } from "@/lib/useTerritorio";
import type { EstadoDto, MunicipioDto, ParroquiaDto } from "@/server/territorio";

type FormEstado = { nombre: string; primerMunicipio: string; primerParroquia: string };
type FormMunicipio = { estado: string; nombre: string; primerParroquia: string };
type FormParroquia = { estado: string; municipio: string; nombre: string };

const estadoInicial: FormEstado = { nombre: "", primerMunicipio: "", primerParroquia: "" };
const municipioInicial: FormMunicipio = { estado: "", nombre: "", primerParroquia: "" };
const parroquiaInicial: FormParroquia = { estado: "", municipio: "", nombre: "" };

export default function TerritorioPage() {
  const territorio = useTerritorio();

  const formEstado = useForm<FormEstado>(estadoInicial);
  const formMunicipio = useForm<FormMunicipio>(municipioInicial);
  const formParroquia = useForm<FormParroquia>(parroquiaInicial);

  const [editingEstado, setEditingEstado] = useState<string | null>(null);
  const [editingMunicipio, setEditingMunicipio] = useState<string | null>(null);
  const [editingParroquia, setEditingParroquia] = useState<string | null>(null);

  const estadoPorDefecto = territorio.estados[0]?.nombre ?? "";
  const estadoMunicipio = formMunicipio.values.estado || estadoPorDefecto;
  const estadoParroquia = formParroquia.values.estado || estadoPorDefecto;
  const municipiosDeParroquia = territorio.municipios.filter(
    (municipio) => municipio.estado === estadoParroquia,
  );
  const municipioParroquia =
    formParroquia.values.municipio || municipiosDeParroquia[0]?.nombre || "";

  function cancelarEstado() {
    formEstado.reset();
    setEditingEstado(null);
  }

  function editarEstado(estado: EstadoDto) {
    formEstado.load({ nombre: estado.nombre, primerMunicipio: "", primerParroquia: "" });
    setEditingEstado(estado.id);
  }

  async function guardarEstado(event: FormEvent) {
    event.preventDefault();
    const nombre = formEstado.values.nombre.trim();
    if (!nombre) return;

    const resultado = editingEstado
      ? await territorio.actualizar("estados", editingEstado, { nombre })
      : await territorio.crear("estados", {
          nombre,
          primerMunicipio: formEstado.values.primerMunicipio.trim(),
          primerParroquia: formEstado.values.primerParroquia.trim(),
        });

    if (resultado.ok) cancelarEstado();
  }

  function cancelarMunicipio() {
    formMunicipio.reset();
    setEditingMunicipio(null);
  }

  function editarMunicipio(municipio: MunicipioDto) {
    formMunicipio.load({ estado: municipio.estado, nombre: municipio.nombre, primerParroquia: "" });
    setEditingMunicipio(municipio.id);
  }

  async function guardarMunicipio(event: FormEvent) {
    event.preventDefault();
    const nombre = formMunicipio.values.nombre.trim();
    if (!nombre || !estadoMunicipio) return;

    const resultado = editingMunicipio
      ? await territorio.actualizar("municipios", editingMunicipio, {
          nombre,
          estado: estadoMunicipio,
        })
      : await territorio.crear("municipios", {
          nombre,
          estado: estadoMunicipio,
          primerParroquia: formMunicipio.values.primerParroquia.trim(),
        });

    if (resultado.ok) cancelarMunicipio();
  }

  function cancelarParroquia() {
    formParroquia.reset();
    setEditingParroquia(null);
  }

  function editarParroquia(parroquia: ParroquiaDto) {
    formParroquia.load({
      estado: parroquia.estado,
      municipio: parroquia.municipio,
      nombre: parroquia.nombre,
    });
    setEditingParroquia(parroquia.id);
  }

  function cambiarEstadoParroquia(estado: string) {
    const primero = territorio.municipios.find(
      (municipio) => municipio.estado === estado,
    )?.nombre;
    formParroquia.setValues({
      ...formParroquia.values,
      estado,
      municipio: primero ?? "",
    });
  }

  async function guardarParroquia(event: FormEvent) {
    event.preventDefault();
    const nombre = formParroquia.values.nombre.trim();
    if (!nombre || !estadoParroquia || !municipioParroquia) return;

    const resultado = editingParroquia
      ? await territorio.actualizar("parroquias", editingParroquia, {
          nombre,
          municipio: municipioParroquia,
          estado: estadoParroquia,
        })
      : await territorio.crear("parroquias", {
          nombre,
          municipio: municipioParroquia,
          estado: estadoParroquia,
        });

    if (resultado.ok) cancelarParroquia();
  }

  const columnasEstados: Column<EstadoDto>[] = [
    { key: "nombre", header: "Estado", value: (estado) => estado.nombre },
    {
      key: "municipios",
      header: "Municipios",
      value: (estado) => estado.municipios,
      align: "right",
    },
    {
      key: "parroquias",
      header: "Parroquias",
      value: (estado) => estado.parroquias,
      align: "right",
    },
    {
      key: "acciones",
      header: "Acciones",
      sortable: false,
      value: () => "",
      cell: (estado) => (
        <div className="flex gap-2">
          <ActionButton onClick={() => editarEstado(estado)} disabled={!territorio.canWrite}>
            Editar
          </ActionButton>
          <ActionButton
            tone="danger"
            disabled={!territorio.canWrite || estado.municipios > 0}
            title={
              estado.municipios > 0
                ? "No se puede borrar: tiene municipios asociados"
                : undefined
            }
            onClick={() => void territorio.eliminar("estados", estado.id)}
          >
            Borrar
          </ActionButton>
        </div>
      ),
    },
  ];

  const columnasMunicipios: Column<MunicipioDto>[] = [
    { key: "estado", header: "Estado", value: (municipio) => municipio.estado },
    { key: "nombre", header: "Municipio", value: (municipio) => municipio.nombre },
    {
      key: "parroquias",
      header: "Parroquias",
      value: (municipio) => municipio.parroquias,
      align: "right",
    },
    {
      key: "acciones",
      header: "Acciones",
      sortable: false,
      value: () => "",
      cell: (municipio) => (
        <div className="flex gap-2">
          <ActionButton
            onClick={() => editarMunicipio(municipio)}
            disabled={!territorio.canWrite}
          >
            Editar
          </ActionButton>
          <ActionButton
            tone="danger"
            disabled={!territorio.canWrite || municipio.parroquias > 0}
            title={
              municipio.parroquias > 0
                ? "No se puede borrar: tiene parroquias asociadas"
                : undefined
            }
            onClick={() => void territorio.eliminar("municipios", municipio.id)}
          >
            Borrar
          </ActionButton>
        </div>
      ),
    },
  ];

  const columnasParroquias: Column<ParroquiaDto>[] = [
    { key: "estado", header: "Estado", value: (parroquia) => parroquia.estado },
    { key: "municipio", header: "Municipio", value: (parroquia) => parroquia.municipio },
    { key: "nombre", header: "Parroquia", value: (parroquia) => parroquia.nombre },
    {
      key: "hitos",
      header: "Hitos",
      value: (parroquia) => parroquia.hitos,
      align: "right",
    },
    {
      key: "acciones",
      header: "Acciones",
      sortable: false,
      value: () => "",
      cell: (parroquia) => (
        <div className="flex gap-2">
          <ActionButton
            onClick={() => editarParroquia(parroquia)}
            disabled={!territorio.canWrite}
          >
            Editar
          </ActionButton>
          <ActionButton
            tone="danger"
            disabled={!territorio.canWrite || parroquia.hitos > 0}
            title={
              parroquia.hitos > 0
                ? "No se puede borrar: tiene hitos asociados"
                : undefined
            }
            onClick={() => void territorio.eliminar("parroquias", parroquia.id)}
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
        title="Módulo: Territorio"
        description="Estados, municipios y parroquias (patrón A del CRUD). Cada tabla tiene paginado, búsqueda y orden por columnas; los borrados respetan las dependencias del modelo."
      />

      <EstadoCarga
        cargando={territorio.source === "loading"}
        error={territorio.source === "error" ? (territorio.error ?? "") : ""}
        aviso=""
        reintentar={territorio.reload}
      />

      {territorio.source === "db" && territorio.error ? (
        <div className="mb-3 rounded-sm border border-rose-200 bg-rose-50 p-2 text-sm text-rose-800">
          <p role="alert">{territorio.error}</p>
        </div>
      ) : null}

      <Card className="p-4">
        <div className="space-y-5">
          <Panel label="Estados">
            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
              <form onSubmit={guardarEstado} className="space-y-2.5">
                <Field
                  label={editingEstado ? "Editar estado" : "Nuevo estado"}
                  htmlFor="estado-nombre"
                >
                  <TextInput
                    id="estado-nombre"
                    value={formEstado.values.nombre}
                    onChange={(event) => formEstado.set("nombre", event.target.value)}
                    placeholder="Nueva Esparta"
                  />
                </Field>
                {!editingEstado && (
                  <>
                  <Field label="Primer municipio" htmlFor="estado-primer-municipio">
                    <TextInput
                      id="estado-primer-municipio"
                      value={formEstado.values.primerMunicipio}
                      onChange={(event) =>
                        formEstado.set("primerMunicipio", event.target.value)
                      }
                      placeholder="Maneiro"
                    />
                  </Field>
                  <Field label="Primera parroquia" htmlFor="estado-primera-parroquia">
                    <TextInput
                      id="estado-primera-parroquia"
                      value={formEstado.values.primerParroquia}
                      onChange={(event) =>
                        formEstado.set("primerParroquia", event.target.value)
                      }
                      placeholder="Porlamar"
                    />
                  </Field>
                  </>
                )}
                <div className="flex gap-2">
                  <Button
                    type="submit"
                    disabled={
                      !territorio.canWrite ||
                      !formEstado.values.nombre.trim() ||
                      (!editingEstado &&
                        (!formEstado.values.primerMunicipio.trim() ||
                          !formEstado.values.primerParroquia.trim()))
                    }
                  >
                    {editingEstado ? "Guardar cambios" : "Agregar estado"}
                  </Button>
                  {editingEstado ? (
                    <Button type="button" variant="secondary" onClick={cancelarEstado}>
                      Cancelar
                    </Button>
                  ) : null}
                </div>
                <Hint>
                  Renombrar un estado propaga el cambio a sus municipios, parroquias e
                  hitos por las claves foráneas del modelo.
                </Hint>
              </form>

              <DataTable
                rows={territorio.estados}
                rowKey={(estado) => estado.id}
                columns={columnasEstados}
                searchText={(estado) => estado.nombre}
                searchPlaceholder="Buscar estado…"
                pageSize={5}
                hint="Un estado solo se puede eliminar si no tiene municipios asociados."
              />
            </div>
          </Panel>

          <Panel label="Municipios">
            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
              <form onSubmit={guardarMunicipio} className="space-y-2.5">
                <Field
                  label={editingMunicipio ? "Editar municipio" : "Nuevo municipio"}
                  htmlFor="municipio-estado"
                >
                  <div className="space-y-1.5">
                    <SelectInput
                      id="municipio-estado"
                      aria-label="Estado del municipio"
                      value={estadoMunicipio}
                      onChange={(event) =>
                        formMunicipio.setValues({
                          ...formMunicipio.values,
                          estado: event.target.value,
                        })
                      }
                    >
                      {territorio.estados.map((estado) => (
                        <option key={estado.id} value={estado.nombre}>
                          {estado.nombre}
                        </option>
                      ))}
                    </SelectInput>
                    <TextInput
                      aria-label="Nombre del municipio"
                      value={formMunicipio.values.nombre}
                      onChange={(event) =>
                        formMunicipio.set("nombre", event.target.value)
                      }
                      placeholder="Maneiro"
                    />
                  </div>
                </Field>
                {!editingMunicipio && (
                  <Field label="Primera parroquia" htmlFor="municipio-primera-parroquia">
                    <TextInput
                      id="municipio-primera-parroquia"
                      value={formMunicipio.values.primerParroquia}
                      onChange={(event) =>
                        formMunicipio.set("primerParroquia", event.target.value)
                      }
                      placeholder="Porlamar"
                    />
                  </Field>
                )}
                <div className="flex gap-2">
                  <Button
                    type="submit"
                    disabled={
                      !territorio.canWrite ||
                      !formMunicipio.values.nombre.trim() ||
                      !estadoMunicipio ||
                      (!editingMunicipio && !formMunicipio.values.primerParroquia.trim())
                    }
                  >
                    {editingMunicipio ? "Guardar cambios" : "Agregar municipio"}
                  </Button>
                  {editingMunicipio ? (
                    <Button type="button" variant="secondary" onClick={cancelarMunicipio}>
                      Cancelar
                    </Button>
                  ) : null}
                </div>
                <Hint>
                  Cambiar el estado de un municipio mueve también sus parroquias e
                  hitos.
                </Hint>
              </form>

              <DataTable
                rows={territorio.municipios}
                rowKey={(municipio) => municipio.id}
                columns={columnasMunicipios}
                searchText={(municipio) => `${municipio.nombre} ${municipio.estado}`}
                searchPlaceholder="Buscar municipio o estado…"
                pageSize={5}
                hint="Un municipio solo se puede eliminar si no tiene parroquias ni rutas asociadas."
              />
            </div>
          </Panel>

          <Panel label="Parroquias">
            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
              <form onSubmit={guardarParroquia} className="space-y-2.5">
                <Field
                  label={editingParroquia ? "Editar parroquia" : "Nueva parroquia"}
                  htmlFor="parroquia-estado"
                >
                  <div className="space-y-1.5">
                    <SelectInput
                      id="parroquia-estado"
                      aria-label="Estado de la parroquia"
                      value={estadoParroquia}
                      onChange={(event) => cambiarEstadoParroquia(event.target.value)}
                    >
                      {territorio.estados.map((estado) => (
                        <option key={estado.id} value={estado.nombre}>
                          {estado.nombre}
                        </option>
                      ))}
                    </SelectInput>
                    <SelectInput
                      aria-label="Municipio de la parroquia"
                      value={municipioParroquia}
                      onChange={(event) =>
                        formParroquia.setValues({
                          ...formParroquia.values,
                          municipio: event.target.value,
                        })
                      }
                    >
                      {municipiosDeParroquia.map((municipio) => (
                        <option key={municipio.id} value={municipio.nombre}>
                          {municipio.nombre}
                        </option>
                      ))}
                    </SelectInput>
                    <TextInput
                      aria-label="Nombre de la parroquia"
                      value={formParroquia.values.nombre}
                      onChange={(event) =>
                        formParroquia.set("nombre", event.target.value)
                      }
                      placeholder="Porlamar"
                    />
                  </div>
                </Field>
                <div className="flex gap-2">
                  <Button
                    type="submit"
                    disabled={
                      !territorio.canWrite ||
                      !formParroquia.values.nombre.trim() ||
                      !municipioParroquia
                    }
                  >
                    {editingParroquia ? "Guardar cambios" : "Agregar parroquia"}
                  </Button>
                  {editingParroquia ? (
                    <Button type="button" variant="secondary" onClick={cancelarParroquia}>
                      Cancelar
                    </Button>
                  ) : null}
                </div>
                <Hint>
                  Una parroquia solo se puede eliminar si no tiene hitos asociados.
                </Hint>
              </form>

              <DataTable
                rows={territorio.parroquias}
                rowKey={(parroquia) => parroquia.id}
                columns={columnasParroquias}
                searchText={(parroquia) =>
                  `${parroquia.nombre} ${parroquia.municipio} ${parroquia.estado}`
                }
                searchPlaceholder="Buscar parroquia, municipio o estado…"
                pageSize={5}
                hint="Las parroquias alimentan los formularios de hitos, rutas y actores."
              />
            </div>
          </Panel>
        </div>
      </Card>
    </div>
  );
}
