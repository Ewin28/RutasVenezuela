"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Hint, Panel } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ActionButton } from "@/components/ui/Detail";
import { EstadoCarga } from "@/components/ui/EstadoCarga";
import { Checkbox, Field, SelectInput, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { useForm } from "@/lib/useRows";
import { useMovilidad } from "@/lib/useMovilidad";
import {
  ESTADOS_PARADA,
  ESTADOS_VIA,
  MODALIDADES_PARADA,
  MODOS_VIA,
  TIPOS_VIA,
} from "@/lib/movilidad-constantes";
import type { ParadaDto, ViaDto } from "@/server/movilidad";

type FormVia = {
  codigo: string;
  nombre: string;
  tipo: string;
  condicionTerreno: string;
  desnivel: string;
  estado: string;
  modos: string[];
};

type FormParada = {
  codigoOficial: string;
  nombre: string;
  modalidad: string;
  codigoVia: string;
  tarifa: string;
  nivelAccesibilidad: string;
  estadoOperativo: string;
  frecuenciaMin: string;
  aforoMax: string;
  apertura: string;
  cierre: string;
  latitud: string;
  longitud: string;
  elevacion: string;
  techo: boolean;
  iluminacion: boolean;
  taquilla: boolean;
  vigilancia: boolean;
  estacionamiento: boolean;
  bicicletas: boolean;
  hitos: string[];
};

const viaInicial: FormVia = {
  codigo: "",
  nombre: "",
  tipo: "avenida",
  condicionTerreno: "",
  desnivel: "",
  estado: "operativa",
  modos: [],
};

const paradaInicial: FormParada = {
  codigoOficial: "",
  nombre: "",
  modalidad: "metro",
  codigoVia: "",
  tarifa: "0",
  nivelAccesibilidad: "3",
  estadoOperativo: "activa",
  frecuenciaMin: "10",
  aforoMax: "80",
  apertura: "06:00",
  cierre: "22:00",
  latitud: "",
  longitud: "",
  elevacion: "",
  techo: false,
  iluminacion: false,
  taquilla: false,
  vigilancia: false,
  estacionamiento: false,
  bicicletas: false,
  hitos: [],
};

function numeroDe(valor: string): number {
  return valor.trim() === "" ? Number.NaN : Number(valor);
}

function banderas(parada: ParadaDto): string {
  const activas: string[] = [];
  if (parada.techo) activas.push("techo");
  if (parada.iluminacion) activas.push("luz");
  if (parada.taquilla) activas.push("taquilla");
  if (parada.vigilancia) activas.push("vigilancia");
  if (parada.estacionamiento) activas.push("estacionamiento");
  if (parada.bicicletas) activas.push("bicicletas");
  return activas.length > 0 ? activas.join(", ") : "—";
}

export default function MovilidadPage() {
  const movilidad = useMovilidad();

  const formVia = useForm<FormVia>(viaInicial);
  const formParada = useForm<FormParada>(paradaInicial);

  const [editingVia, setEditingVia] = useState<string | null>(null);
  const [editingParada, setEditingParada] = useState<string | null>(null);

  const codigoViaParada =
    formParada.values.codigoVia || movilidad.vias[0]?.codigo || "";

  function cancelarVia() {
    formVia.reset();
    setEditingVia(null);
  }

  function editarVia(via: ViaDto) {
    formVia.load({
      codigo: via.codigo,
      nombre: via.nombre,
      tipo: via.tipo,
      condicionTerreno: via.condicionTerreno,
      desnivel: via.desnivel ?? "",
      estado: via.estado,
      modos: [...via.modos],
    });
    setEditingVia(via.id);
  }

  function alternarModo(modo: string, activo: boolean) {
    const actuales = formVia.values.modos;
    formVia.set(
      "modos",
      activo ? [...actuales, modo] : actuales.filter((item) => item !== modo),
    );
  }

  async function guardarVia(event: FormEvent) {
    event.preventDefault();
    const codigo = formVia.values.codigo.trim();
    const nombre = formVia.values.nombre.trim();
    if (!codigo || !nombre) return;

    const datos = {
      codigo,
      nombre,
      tipo: formVia.values.tipo,
      condicionTerreno: formVia.values.condicionTerreno.trim(),
      desnivel:
        formVia.values.desnivel.trim() === ""
          ? undefined
          : numeroDe(formVia.values.desnivel),
      estado: formVia.values.estado,
      modos: formVia.values.modos,
    };

    const resultado = editingVia
      ? await movilidad.actualizar("vias", editingVia, datos)
      : await movilidad.crear("vias", datos);

    if (resultado.ok) cancelarVia();
  }

  function cancelarParada() {
    formParada.reset();
    setEditingParada(null);
  }

  function editarParada(parada: ParadaDto) {
    formParada.load({
      codigoOficial: parada.codigoOficial,
      nombre: parada.nombre,
      modalidad: parada.modalidad,
      codigoVia: parada.codigoVia,
      tarifa: parada.tarifa,
      nivelAccesibilidad: String(parada.nivelAccesibilidad),
      estadoOperativo: parada.estadoOperativo,
      frecuenciaMin: String(parada.frecuenciaMin),
      aforoMax: String(parada.aforoMax),
      apertura: parada.apertura,
      cierre: parada.cierre,
      latitud: parada.latitud,
      longitud: parada.longitud,
      elevacion: parada.elevacion ?? "",
      techo: parada.techo,
      iluminacion: parada.iluminacion,
      taquilla: parada.taquilla,
      vigilancia: parada.vigilancia,
      estacionamiento: parada.estacionamiento,
      bicicletas: parada.bicicletas,
      hitos: parada.hitos.map((hito) => hito.id),
    });
    setEditingParada(parada.id);
  }

  async function guardarParada(event: FormEvent) {
    event.preventDefault();
    const codigoOficial = formParada.values.codigoOficial.trim();
    const nombre = formParada.values.nombre.trim();
    if (!codigoOficial || !nombre || !codigoViaParada) return;

    const datos = {
      codigoOficial,
      nombre,
      modalidad: formParada.values.modalidad,
      codigoVia: codigoViaParada,
      tarifa: numeroDe(formParada.values.tarifa),
      nivelAccesibilidad: numeroDe(formParada.values.nivelAccesibilidad),
      estadoOperativo: formParada.values.estadoOperativo,
      frecuenciaMin: numeroDe(formParada.values.frecuenciaMin),
      aforoMax: numeroDe(formParada.values.aforoMax),
      apertura: formParada.values.apertura,
      cierre: formParada.values.cierre,
      latitud: numeroDe(formParada.values.latitud),
      longitud: numeroDe(formParada.values.longitud),
      elevacion:
        formParada.values.elevacion.trim() === ""
          ? undefined
          : numeroDe(formParada.values.elevacion),
      techo: formParada.values.techo,
      iluminacion: formParada.values.iluminacion,
      taquilla: formParada.values.taquilla,
      vigilancia: formParada.values.vigilancia,
      estacionamiento: formParada.values.estacionamiento,
      bicicletas: formParada.values.bicicletas,
      hitos: formParada.values.hitos,
    };

    const resultado = editingParada
      ? await movilidad.actualizar("paradas", editingParada, datos)
      : await movilidad.crear("paradas", datos);

    if (resultado.ok) cancelarParada();
  }

  const columnasVias: Column<ViaDto>[] = [
    { key: "codigo", header: "Código", value: (via) => via.codigo },
    { key: "nombre", header: "Vía", value: (via) => via.nombre },
    { key: "tipo", header: "Tipo", value: (via) => via.tipo },
    { key: "estado", header: "Estado", value: (via) => via.estado },
    {
      key: "modos",
      header: "Modos",
      sortable: false,
      value: (via) => via.modos.join(", "),
      cell: (via) => (
        <span className="text-[11px] text-muted">{via.modos.join(", ") || "—"}</span>
      ),
    },
    {
      key: "paradas",
      header: "Paradas",
      value: (via) => via.paradas,
      align: "right",
    },
    {
      key: "acciones",
      header: "Acciones",
      sortable: false,
      value: () => "",
      cell: (via) => (
        <div className="flex gap-2">
          <ActionButton onClick={() => editarVia(via)} disabled={!movilidad.canWrite}>
            Editar
          </ActionButton>
          <ActionButton
            tone="danger"
            disabled={!movilidad.canWrite || via.paradas > 0}
            title={
              via.paradas > 0
                ? "No se puede borrar: tiene paradas asociadas"
                : undefined
            }
            onClick={() => void movilidad.eliminar("vias", via.id)}
          >
            Borrar
          </ActionButton>
        </div>
      ),
    },
  ];

  const columnasParadas: Column<ParadaDto>[] = [
    {
      key: "codigo",
      header: "Código",
      value: (parada) => parada.codigoOficial,
    },
    { key: "nombre", header: "Parada", value: (parada) => parada.nombre },
    { key: "modalidad", header: "Modalidad", value: (parada) => parada.modalidad },
    { key: "via", header: "Vía", value: (parada) => parada.via },
    {
      key: "estado",
      header: "Estado",
      value: (parada) => parada.estadoOperativo,
    },
    {
      key: "tarifa",
      header: "Tarifa",
      value: (parada) => Number(parada.tarifa),
      align: "right",
      cell: (parada) => `$${Number(parada.tarifa).toFixed(2)}`,
    },
    {
      key: "hitos",
      header: "Hitos",
      value: (parada) => parada.hitos.length,
      align: "right",
    },
    {
      key: "acciones",
      header: "Acciones",
      sortable: false,
      value: () => "",
      cell: (parada) => (
        <div className="flex gap-2">
          <ActionButton
            onClick={() => editarParada(parada)}
            disabled={!movilidad.canWrite}
          >
            Editar
          </ActionButton>
          <ActionButton
            tone="danger"
            disabled={!movilidad.canWrite}
            onClick={() => void movilidad.eliminar("paradas", parada.id)}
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
        title="Módulo: Movilidad"
        description="Vías con sus modos permitidos y paradas de transporte con accesibilidad, horario y hitos cercanos. Cada tabla tiene paginado, búsqueda y orden por columnas."
      />

      <EstadoCarga
        cargando={movilidad.source === "loading"}
        error={movilidad.source === "error" ? (movilidad.error ?? "") : ""}
        aviso=""
        reintentar={movilidad.reload}
      />

      {movilidad.source === "db" && movilidad.error ? (
        <div className="mb-3 rounded-sm border border-rose-200 bg-rose-50 p-2 text-sm text-rose-800">
          <p role="alert">{movilidad.error}</p>
        </div>
      ) : null}

      <Card className="p-4">
        <div className="space-y-5">
          <Panel label="Vías">
            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
              <form onSubmit={guardarVia} className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Código" htmlFor="via-codigo">
                    <TextInput
                      id="via-codigo"
                      value={formVia.values.codigo}
                      onChange={(event) => formVia.set("codigo", event.target.value)}
                      placeholder="V-010"
                    />
                  </Field>
                  <Field label="Tipo" htmlFor="via-tipo">
                    <SelectInput
                      id="via-tipo"
                      value={formVia.values.tipo}
                      onChange={(event) => formVia.set("tipo", event.target.value)}
                    >
                      {TIPOS_VIA.map((tipo) => (
                        <option key={tipo} value={tipo}>
                          {tipo}
                        </option>
                      ))}
                    </SelectInput>
                  </Field>
                </div>

                <Field label="Nombre" htmlFor="via-nombre">
                  <TextInput
                    id="via-nombre"
                    value={formVia.values.nombre}
                    onChange={(event) => formVia.set("nombre", event.target.value)}
                    placeholder="Avenida Libertador"
                  />
                </Field>

                <div className="grid grid-cols-2 gap-2">
                  <Field label="Condición del terreno" htmlFor="via-terreno">
                    <TextInput
                      id="via-terreno"
                      value={formVia.values.condicionTerreno}
                      onChange={(event) =>
                        formVia.set("condicionTerreno", event.target.value)
                      }
                      placeholder="asfalto"
                    />
                  </Field>
                  <Field label="Desnivel (m)" htmlFor="via-desnivel">
                    <TextInput
                      id="via-desnivel"
                      type="number"
                      step="0.01"
                      value={formVia.values.desnivel}
                      onChange={(event) => formVia.set("desnivel", event.target.value)}
                      placeholder="12.50"
                    />
                  </Field>
                </div>

                <Field label="Estado" htmlFor="via-estado">
                  <SelectInput
                    id="via-estado"
                    value={formVia.values.estado}
                    onChange={(event) => formVia.set("estado", event.target.value)}
                  >
                    {ESTADOS_VIA.map((estado) => (
                      <option key={estado} value={estado}>
                        {estado}
                      </option>
                    ))}
                  </SelectInput>
                </Field>

                <Field label="Modos permitidos">
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                    {MODOS_VIA.map((modo) => (
                      <Checkbox
                        key={modo}
                        label={modo}
                        checked={formVia.values.modos.includes(modo)}
                        onChange={(event) => alternarModo(modo, event.target.checked)}
                      />
                    ))}
                  </div>
                </Field>

                <div className="flex gap-2">
                  <Button
                    type="submit"
                    disabled={
                      !movilidad.canWrite ||
                      !formVia.values.codigo.trim() ||
                      !formVia.values.nombre.trim() ||
                      !formVia.values.condicionTerreno.trim()
                    }
                  >
                    {editingVia ? "Guardar cambios" : "Agregar vía"}
                  </Button>
                  {editingVia ? (
                    <Button type="button" variant="secondary" onClick={cancelarVia}>
                      Cancelar
                    </Button>
                  ) : null}
                </div>
                <Hint>
                  Una vía con cierre total por mantenimiento no puede tener paradas
                  activas (R19). El cierre se controla en las dos direcciones.
                </Hint>
              </form>

              <DataTable
                rows={movilidad.vias}
                rowKey={(via) => via.id}
                columns={columnasVias}
                searchText={(via) =>
                  `${via.codigo} ${via.nombre} ${via.tipo} ${via.estado} ${via.modos.join(" ")}`
                }
                searchPlaceholder="Buscar vía, tipo o modo…"
                pageSize={5}
                hint="Una vía solo se puede eliminar si no tiene paradas, incidencias ni rutas asociadas."
              />
            </div>
          </Panel>

          <Panel label="Paradas">
            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
              <form onSubmit={guardarParada} className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Código oficial" htmlFor="parada-codigo">
                    <TextInput
                      id="parada-codigo"
                      value={formParada.values.codigoOficial}
                      onChange={(event) =>
                        formParada.set("codigoOficial", event.target.value)
                      }
                      placeholder="P-010"
                    />
                  </Field>
                  <Field label="Modalidad" htmlFor="parada-modalidad">
                    <SelectInput
                      id="parada-modalidad"
                      value={formParada.values.modalidad}
                      onChange={(event) =>
                        formParada.set("modalidad", event.target.value)
                      }
                    >
                      {MODALIDADES_PARADA.map((modalidad) => (
                        <option key={modalidad} value={modalidad}>
                          {modalidad}
                        </option>
                      ))}
                    </SelectInput>
                  </Field>
                </div>

                <Field label="Nombre" htmlFor="parada-nombre">
                  <TextInput
                    id="parada-nombre"
                    value={formParada.values.nombre}
                    onChange={(event) => formParada.set("nombre", event.target.value)}
                    placeholder="Estación Parque Carabobo"
                  />
                </Field>

                <Field label="Vía" htmlFor="parada-via">
                  <SelectInput
                    id="parada-via"
                    value={codigoViaParada}
                    onChange={(event) =>
                      formParada.set("codigoVia", event.target.value)
                    }
                  >
                    {movilidad.vias.map((via) => (
                      <option key={via.id} value={via.codigo}>
                        {via.codigo} — {via.nombre}
                      </option>
                    ))}
                  </SelectInput>
                </Field>

                <div className="grid grid-cols-3 gap-2">
                  <Field label="Tarifa" htmlFor="parada-tarifa">
                    <TextInput
                      id="parada-tarifa"
                      type="number"
                      step="0.01"
                      value={formParada.values.tarifa}
                      onChange={(event) => formParada.set("tarifa", event.target.value)}
                    />
                  </Field>
                  <Field label="Accesibilidad" htmlFor="parada-accesibilidad">
                    <TextInput
                      id="parada-accesibilidad"
                      type="number"
                      value={formParada.values.nivelAccesibilidad}
                      onChange={(event) =>
                        formParada.set("nivelAccesibilidad", event.target.value)
                      }
                    />
                  </Field>
                  <Field label="Estado" htmlFor="parada-estado">
                    <SelectInput
                      id="parada-estado"
                      value={formParada.values.estadoOperativo}
                      onChange={(event) =>
                        formParada.set("estadoOperativo", event.target.value)
                      }
                    >
                      {ESTADOS_PARADA.map((estado) => (
                        <option key={estado} value={estado}>
                          {estado}
                        </option>
                      ))}
                    </SelectInput>
                  </Field>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Field label="Frecuencia (min)" htmlFor="parada-frecuencia">
                    <TextInput
                      id="parada-frecuencia"
                      type="number"
                      value={formParada.values.frecuenciaMin}
                      onChange={(event) =>
                        formParada.set("frecuenciaMin", event.target.value)
                      }
                    />
                  </Field>
                  <Field label="Aforo máximo" htmlFor="parada-aforo">
                    <TextInput
                      id="parada-aforo"
                      type="number"
                      value={formParada.values.aforoMax}
                      onChange={(event) => formParada.set("aforoMax", event.target.value)}
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Field label="Apertura" htmlFor="parada-apertura">
                    <TextInput
                      id="parada-apertura"
                      type="time"
                      value={formParada.values.apertura}
                      onChange={(event) => formParada.set("apertura", event.target.value)}
                    />
                  </Field>
                  <Field label="Cierre" htmlFor="parada-cierre">
                    <TextInput
                      id="parada-cierre"
                      type="time"
                      value={formParada.values.cierre}
                      onChange={(event) => formParada.set("cierre", event.target.value)}
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <Field label="Latitud" htmlFor="parada-latitud">
                    <TextInput
                      id="parada-latitud"
                      type="number"
                      step="0.000001"
                      value={formParada.values.latitud}
                      onChange={(event) => formParada.set("latitud", event.target.value)}
                      placeholder="10.4961"
                    />
                  </Field>
                  <Field label="Longitud" htmlFor="parada-longitud">
                    <TextInput
                      id="parada-longitud"
                      type="number"
                      step="0.000001"
                      value={formParada.values.longitud}
                      onChange={(event) =>
                        formParada.set("longitud", event.target.value)
                      }
                      placeholder="-66.9001"
                    />
                  </Field>
                  <Field label="Elevación" htmlFor="parada-elevacion">
                    <TextInput
                      id="parada-elevacion"
                      type="number"
                      step="0.01"
                      value={formParada.values.elevacion}
                      onChange={(event) =>
                        formParada.set("elevacion", event.target.value)
                      }
                    />
                  </Field>
                </div>

                <Field label="Servicios">
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                    <Checkbox
                      label="Techo"
                      checked={formParada.values.techo}
                      onChange={(event) =>
                        formParada.set("techo", event.target.checked)
                      }
                    />
                    <Checkbox
                      label="Iluminación"
                      checked={formParada.values.iluminacion}
                      onChange={(event) =>
                        formParada.set("iluminacion", event.target.checked)
                      }
                    />
                    <Checkbox
                      label="Taquilla"
                      checked={formParada.values.taquilla}
                      onChange={(event) =>
                        formParada.set("taquilla", event.target.checked)
                      }
                    />
                    <Checkbox
                      label="Vigilancia"
                      checked={formParada.values.vigilancia}
                      onChange={(event) =>
                        formParada.set("vigilancia", event.target.checked)
                      }
                    />
                    <Checkbox
                      label="Estacionamiento"
                      checked={formParada.values.estacionamiento}
                      onChange={(event) =>
                        formParada.set("estacionamiento", event.target.checked)
                      }
                    />
                    <Checkbox
                      label="Bicicletas"
                      checked={formParada.values.bicicletas}
                      onChange={(event) =>
                        formParada.set("bicicletas", event.target.checked)
                      }
                    />
                  </div>
                </Field>

                <Field label="Hitos cercanos" htmlFor="parada-hitos">
                  <select
                    id="parada-hitos"
                    multiple
                    size={5}
                    className="w-full rounded-sm border border-line-strong bg-surface px-2 py-1 text-[12px] text-ink outline-none focus:border-ink-soft"
                    value={formParada.values.hitos}
                    onChange={(event) =>
                      formParada.set(
                        "hitos",
                        Array.from(event.target.selectedOptions).map(
                          (opcion) => opcion.value,
                        ),
                      )
                    }
                  >
                    {movilidad.hitos.map((hito) => (
                      <option key={hito.id} value={hito.id}>
                        {hito.etiqueta}
                      </option>
                    ))}
                  </select>
                </Field>

                <div className="flex gap-2">
                  <Button
                    type="submit"
                    disabled={
                      !movilidad.canWrite ||
                      !formParada.values.codigoOficial.trim() ||
                      !formParada.values.nombre.trim() ||
                      !codigoViaParada
                    }
                  >
                    {editingParada ? "Guardar cambios" : "Agregar parada"}
                  </Button>
                  {editingParada ? (
                    <Button type="button" variant="secondary" onClick={cancelarParada}>
                      Cancelar
                    </Button>
                  ) : null}
                </div>
                <Hint>
                  La tarifa, la frecuencia, el aforo y el horario se validan contra
                  R18. Los hitos cercanos se reemplazan completos en cada guardado.
                </Hint>
              </form>

              <DataTable
                rows={movilidad.paradas}
                rowKey={(parada) => parada.id}
                columns={columnasParadas}
                searchText={(parada) =>
                  `${parada.codigoOficial} ${parada.nombre} ${parada.modalidad} ${parada.via} ${parada.estadoOperativo} ${banderas(parada)}`
                }
                searchPlaceholder="Buscar parada, modalidad o vía…"
                pageSize={5}
                hint="Una parada solo se puede eliminar si no tiene incidencias ni rutas que la referencien."
              />
            </div>
          </Panel>
        </div>
      </Card>
    </div>
  );
}
