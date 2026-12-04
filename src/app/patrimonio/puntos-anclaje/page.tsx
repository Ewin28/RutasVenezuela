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
import { usePatrimonio } from "@/lib/usePatrimonio";
import type { PuntoDto } from "@/server/patrimonio";

type FormPunto = {
  codigo: string;
  hitoId: string;
  idRecurso3d: string;
  escala: string;
  radioActivacion: string;
  latitud: string;
  longitud: string;
  altitud: string;
  azimut: string;
  inclinacion: string;
  rotacion: string;
};

const puntoInicial: FormPunto = {
  codigo: "",
  hitoId: "",
  idRecurso3d: "",
  escala: "1",
  radioActivacion: "5",
  latitud: "",
  longitud: "",
  altitud: "0",
  azimut: "0",
  inclinacion: "0",
  rotacion: "0",
};

function numeroDe(valor: string): number {
  return valor.trim() === "" ? Number.NaN : Number(valor);
}

export default function PuntosAnclajePage() {
  const patrimonio = usePatrimonio();

  const formPunto = useForm<FormPunto>(puntoInicial);
  const [editingPunto, setEditingPunto] = useState<string | null>(null);

  const hitoPunto = formPunto.values.hitoId || patrimonio.hitos[0]?.id || "";

  function cancelarPunto() {
    formPunto.reset();
    setEditingPunto(null);
  }

  function editarPunto(punto: PuntoDto) {
    formPunto.load({
      codigo: punto.codigo,
      hitoId: punto.hitoId,
      idRecurso3d: punto.idRecurso3d,
      escala: punto.escala,
      radioActivacion: punto.radioActivacion,
      latitud: punto.latitud,
      longitud: punto.longitud,
      altitud: punto.altitud,
      azimut: punto.azimut,
      inclinacion: punto.inclinacion,
      rotacion: punto.rotacion,
    });
    setEditingPunto(punto.id);
  }

  async function guardarPunto(event: FormEvent) {
    event.preventDefault();
    const codigo = formPunto.values.codigo.trim();
    const idRecurso3d = formPunto.values.idRecurso3d.trim();
    if (!codigo || !idRecurso3d || !hitoPunto) return;

    const datos = {
      codigo,
      hitoId: hitoPunto,
      idRecurso3d,
      escala: numeroDe(formPunto.values.escala),
      radioActivacion: numeroDe(formPunto.values.radioActivacion),
      latitud: numeroDe(formPunto.values.latitud),
      longitud: numeroDe(formPunto.values.longitud),
      altitud: numeroDe(formPunto.values.altitud),
      azimut: numeroDe(formPunto.values.azimut),
      inclinacion: numeroDe(formPunto.values.inclinacion),
      rotacion: numeroDe(formPunto.values.rotacion),
    };

    const resultado = editingPunto
      ? await patrimonio.actualizar("puntos", editingPunto, datos)
      : await patrimonio.crear("puntos", datos);

    if (resultado.ok) cancelarPunto();
  }

  const columnasPuntos: Column<PuntoDto>[] = [
    { key: "codigo", header: "Código", value: (punto) => punto.codigo },
    { key: "hito", header: "Hito", value: (punto) => punto.hitoEtiqueta },
    {
      key: "recurso",
      header: "Recurso 3D",
      value: (punto) => punto.idRecurso3d,
    },
    {
      key: "escala",
      header: "Escala",
      align: "right",
      value: (punto) => Number(punto.escala),
    },
    {
      key: "radio",
      header: "Radio",
      align: "right",
      value: (punto) => Number(punto.radioActivacion),
    },
    {
      key: "ubicacion",
      header: "Ubicación",
      sortable: false,
      value: (punto) => `${punto.latitud}, ${punto.longitud}`,
      cell: (punto) => (
        <span className="text-[11px] text-muted">
          {punto.latitud}, {punto.longitud}
        </span>
      ),
    },
    {
      key: "acciones",
      header: "Acciones",
      sortable: false,
      value: () => "",
      cell: (punto) => (
        <div className="flex gap-2">
          <ActionButton
            onClick={() => editarPunto(punto)}
            disabled={!patrimonio.canWrite}
          >
            Editar
          </ActionButton>
          <ActionButton
            tone="danger"
            disabled={!patrimonio.canWrite}
            onClick={() => void patrimonio.eliminar("puntos", punto.id)}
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
        title="Módulo: Patrimonio — Puntos de anclaje"
        description="Puntos de anclaje de los recursos 3D sobre cada hito, con escala, radio de activación, ubicación y orientación. La tabla tiene paginado, búsqueda y orden por columnas."
      />

      <EstadoCarga
        cargando={patrimonio.source === "loading"}
        error={patrimonio.source === "error" ? (patrimonio.error ?? "") : ""}
        aviso=""
        reintentar={patrimonio.reload}
      />

      {patrimonio.source === "db" && patrimonio.error ? (
        <div className="mb-3 rounded-sm border border-rose-200 bg-rose-50 p-2 text-sm text-rose-800">
          <p role="alert">{patrimonio.error}</p>
        </div>
      ) : null}

      <Card className="p-4">
        <Panel label="Puntos de anclaje">
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
            <form onSubmit={guardarPunto} className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <Field label="Código" htmlFor="punto-codigo">
                  <TextInput
                    id="punto-codigo"
                    value={formPunto.values.codigo}
                    onChange={(event) => formPunto.set("codigo", event.target.value)}
                    placeholder="PA-010"
                  />
                </Field>
                <Field label="Escala" htmlFor="punto-escala">
                  <TextInput
                    id="punto-escala"
                    type="number"
                    step="0.001"
                    min="0.001"
                    value={formPunto.values.escala}
                    onChange={(event) => formPunto.set("escala", event.target.value)}
                  />
                </Field>
              </div>

              <Field label="Hito" htmlFor="punto-hito">
                <SelectInput
                  id="punto-hito"
                  value={hitoPunto}
                  onChange={(event) => formPunto.set("hitoId", event.target.value)}
                >
                  {patrimonio.hitos.map((hito) => (
                    <option key={hito.id} value={hito.id}>
                      {hito.etiqueta}
                    </option>
                  ))}
                </SelectInput>
              </Field>

              <Field label="Recurso 3D" htmlFor="punto-recurso">
                <TextInput
                  id="punto-recurso"
                  value={formPunto.values.idRecurso3d}
                  onChange={(event) =>
                    formPunto.set("idRecurso3d", event.target.value)
                  }
                  placeholder="modelo-catedral.glb"
                />
              </Field>

              <div className="grid grid-cols-2 gap-2">
                <Field label="Radio de activación" htmlFor="punto-radio">
                  <TextInput
                    id="punto-radio"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={formPunto.values.radioActivacion}
                    onChange={(event) =>
                      formPunto.set("radioActivacion", event.target.value)
                    }
                  />
                </Field>
                <Field label="Altitud" htmlFor="punto-altitud">
                  <TextInput
                    id="punto-altitud"
                    type="number"
                    step="0.01"
                    value={formPunto.values.altitud}
                    onChange={(event) => formPunto.set("altitud", event.target.value)}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Field label="Latitud" htmlFor="punto-latitud">
                  <TextInput
                    id="punto-latitud"
                    type="number"
                    step="0.000001"
                    min="-90"
                    max="90"
                    value={formPunto.values.latitud}
                    onChange={(event) => formPunto.set("latitud", event.target.value)}
                    placeholder="10.5061"
                  />
                </Field>
                <Field label="Longitud" htmlFor="punto-longitud">
                  <TextInput
                    id="punto-longitud"
                    type="number"
                    step="0.000001"
                    min="-180"
                    max="180"
                    value={formPunto.values.longitud}
                    onChange={(event) => formPunto.set("longitud", event.target.value)}
                    placeholder="-66.9146"
                  />
                </Field>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <Field label="Azimut" htmlFor="punto-azimut">
                  <TextInput
                    id="punto-azimut"
                    type="number"
                    step="0.01"
                    min="0"
                    max="359.99"
                    value={formPunto.values.azimut}
                    onChange={(event) => formPunto.set("azimut", event.target.value)}
                  />
                </Field>
                <Field label="Inclinación" htmlFor="punto-inclinacion">
                  <TextInput
                    id="punto-inclinacion"
                    type="number"
                    step="0.01"
                    min="-90"
                    max="90"
                    value={formPunto.values.inclinacion}
                    onChange={(event) =>
                      formPunto.set("inclinacion", event.target.value)
                    }
                  />
                </Field>
                <Field label="Rotación" htmlFor="punto-rotacion">
                  <TextInput
                    id="punto-rotacion"
                    type="number"
                    step="0.01"
                    min="0"
                    max="359.99"
                    value={formPunto.values.rotacion}
                    onChange={(event) => formPunto.set("rotacion", event.target.value)}
                  />
                </Field>
              </div>

              <div className="flex gap-2">
                <Button
                  type="submit"
                  disabled={
                    !patrimonio.canWrite ||
                    !formPunto.values.codigo.trim() ||
                    !formPunto.values.idRecurso3d.trim() ||
                    !hitoPunto
                  }
                >
                  {editingPunto ? "Guardar cambios" : "Agregar punto"}
                </Button>
                {editingPunto ? (
                  <Button type="button" variant="secondary" onClick={cancelarPunto}>
                    Cancelar
                  </Button>
                ) : null}
              </div>
              <Hint>
                R09/M09: la escala y el radio deben ser mayores que cero, el azimut
                y la rotación van de 0 a menos de 360 y la inclinación entre -90 y
                90. La latitud y la longitud se validan contra R01.
              </Hint>
            </form>

            <DataTable
              rows={patrimonio.puntos}
              rowKey={(punto) => punto.id}
              columns={columnasPuntos}
              searchText={(punto) =>
                `${punto.codigo} ${punto.hitoEtiqueta} ${punto.idRecurso3d} ${punto.latitud} ${punto.longitud}`
              }
              searchPlaceholder="Buscar punto, hito o recurso 3D…"
              pageSize={5}
              hint="Un punto de anclaje pertenece a un hito y se identifica por su código dentro de ese hito."
            />
          </div>
        </Panel>
      </Card>
    </div>
  );
}
