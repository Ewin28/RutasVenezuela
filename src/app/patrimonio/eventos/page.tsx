"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Hint, Panel } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ActionButton } from "@/components/ui/Detail";
import { EstadoCarga } from "@/components/ui/EstadoCarga";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { useForm } from "@/lib/useRows";
import { usePatrimonio } from "@/lib/usePatrimonio";
import type { EventoDto } from "@/server/patrimonio";

type FormEvento = {
  nombreEvento: string;
  hitoId: string;
  fechaInicio: string;
  fechaFin: string;
  descripcion: string;
};

const eventoInicial: FormEvento = {
  nombreEvento: "",
  hitoId: "",
  fechaInicio: "",
  fechaFin: "",
  descripcion: "",
};

export default function EventosPage() {
  const patrimonio = usePatrimonio();

  const formEvento = useForm<FormEvento>(eventoInicial);
  const [editingEvento, setEditingEvento] = useState<string | null>(null);

  const hitoEvento = formEvento.values.hitoId || patrimonio.hitos[0]?.id || "";

  function cancelarEvento() {
    formEvento.reset();
    setEditingEvento(null);
  }

  function editarEvento(evento: EventoDto) {
    formEvento.load({
      nombreEvento: evento.nombreEvento,
      hitoId: evento.hitoId,
      fechaInicio: evento.fechaInicio,
      fechaFin: evento.fechaFin,
      descripcion: evento.descripcion ?? "",
    });
    setEditingEvento(evento.id);
  }

  async function guardarEvento(event: FormEvent) {
    event.preventDefault();
    const nombreEvento = formEvento.values.nombreEvento.trim();
    const fechaInicio = formEvento.values.fechaInicio;
    const fechaFin = formEvento.values.fechaFin;
    if (!nombreEvento || !hitoEvento || !fechaInicio || !fechaFin) return;

    const descripcion = formEvento.values.descripcion.trim();
    const datos = {
      nombreEvento,
      hitoId: hitoEvento,
      fechaInicio,
      fechaFin,
      descripcion: descripcion === "" ? undefined : descripcion,
    };

    const resultado = editingEvento
      ? await patrimonio.actualizar("eventos", editingEvento, datos)
      : await patrimonio.crear("eventos", datos);

    if (resultado.ok) cancelarEvento();
  }

  const columnasEventos: Column<EventoDto>[] = [
    { key: "evento", header: "Evento", value: (evento) => evento.nombreEvento },
    { key: "hito", header: "Hito", value: (evento) => evento.hitoEtiqueta },
    { key: "inicio", header: "Inicio", value: (evento) => evento.fechaInicio },
    { key: "fin", header: "Fin", value: (evento) => evento.fechaFin },
    {
      key: "acciones",
      header: "Acciones",
      sortable: false,
      value: () => "",
      cell: (evento) => (
        <div className="flex gap-2">
          <ActionButton
            onClick={() => editarEvento(evento)}
            disabled={!patrimonio.canWrite}
          >
            Editar
          </ActionButton>
          <ActionButton
            tone="danger"
            disabled={!patrimonio.canWrite}
            onClick={() => void patrimonio.eliminar("eventos", evento.id)}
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
        title="Módulo: Patrimonio — Eventos"
        description="Eventos programados en los hitos turísticos, con fecha de inicio, fecha de fin y una descripción opcional. La tabla tiene paginado, búsqueda y orden por columnas."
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
        <Panel label="Eventos">
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
            <form onSubmit={guardarEvento} className="space-y-2.5">
              <Field label="Nombre del evento" htmlFor="evento-nombre">
                <TextInput
                  id="evento-nombre"
                  value={formEvento.values.nombreEvento}
                  onChange={(event) =>
                    formEvento.set("nombreEvento", event.target.value)
                  }
                  placeholder="Noche de museos"
                />
              </Field>

              <Field label="Hito" htmlFor="evento-hito">
                <SelectInput
                  id="evento-hito"
                  value={hitoEvento}
                  onChange={(event) => formEvento.set("hitoId", event.target.value)}
                >
                  {patrimonio.hitos.map((hito) => (
                    <option key={hito.id} value={hito.id}>
                      {hito.etiqueta}
                    </option>
                  ))}
                </SelectInput>
              </Field>

              <div className="grid grid-cols-2 gap-2">
                <Field label="Fecha de inicio" htmlFor="evento-inicio">
                  <TextInput
                    id="evento-inicio"
                    type="date"
                    value={formEvento.values.fechaInicio}
                    onChange={(event) =>
                      formEvento.set("fechaInicio", event.target.value)
                    }
                  />
                </Field>
                <Field label="Fecha de fin" htmlFor="evento-fin">
                  <TextInput
                    id="evento-fin"
                    type="date"
                    value={formEvento.values.fechaFin}
                    onChange={(event) => formEvento.set("fechaFin", event.target.value)}
                  />
                </Field>
              </div>

              <Field label="Descripción (opcional)" htmlFor="evento-descripcion">
                <TextArea
                  id="evento-descripcion"
                  value={formEvento.values.descripcion}
                  onChange={(event) =>
                    formEvento.set("descripcion", event.target.value)
                  }
                  placeholder="Apertura nocturna con visitas guiadas."
                />
              </Field>

              <div className="flex gap-2">
                <Button
                  type="submit"
                  disabled={
                    !patrimonio.canWrite ||
                    !formEvento.values.nombreEvento.trim() ||
                    !hitoEvento ||
                    !formEvento.values.fechaInicio ||
                    !formEvento.values.fechaFin
                  }
                >
                  {editingEvento ? "Guardar cambios" : "Agregar evento"}
                </Button>
                {editingEvento ? (
                  <Button type="button" variant="secondary" onClick={cancelarEvento}>
                    Cancelar
                  </Button>
                ) : null}
              </div>
              <Hint>
                La fecha de fin no puede ser anterior a la de inicio (M07/R07). Un
                hito cerrado permanentemente no admite eventos (M08/R08).
              </Hint>
            </form>

            <DataTable
              rows={patrimonio.eventos}
              rowKey={(evento) => evento.id}
              columns={columnasEventos}
              searchText={(evento) =>
                `${evento.nombreEvento} ${evento.hitoEtiqueta} ${evento.fechaInicio} ${evento.fechaFin} ${evento.descripcion ?? ""}`
              }
              searchPlaceholder="Buscar evento, hito o fecha…"
              pageSize={5}
              hint="Las fechas del evento se validan contra M07/R07 y el hito contra M08/R08."
            />
          </div>
        </Panel>
      </Card>
    </div>
  );
}
