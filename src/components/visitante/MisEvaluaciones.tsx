"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Panel } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Field, TextArea } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { StarRating } from "@/components/ui/Stars";
import { PublicarEvaluacion } from "@/components/visitante/PublicarEvaluacion";
import { apiSend, describeApiError } from "@/lib/apiClient";
import type { DestinoEvaluable, Evaluacion } from "@/lib/seguimiento";

export function MisEvaluaciones({
  evaluaciones,
  destinos,
}: {
  evaluaciones: Evaluacion[];
  destinos: DestinoEvaluable[];
}) {
  const [filas, setFilas] = useState(evaluaciones);
  const [edicion, setEdicion] = useState<Evaluacion | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");

  async function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!edicion || guardando) return;
    const { id, calificacion, seguridad, opinion } = edicion;
    setGuardando(true);
    setError("");
    try {
      const { data } = await apiSend<{ data: Evaluacion }>(
        `/api/evaluaciones/${id}`, "PUT", { calificacion, seguridad, opinion },
      );
      setFilas((actuales) => actuales.map((fila) => fila.id === data.id ? data : fila));
      setEdicion(null);
      setAviso("Evaluación actualizada.");
    } catch (error) {
      setError(describeApiError(error));
    } finally {
      setGuardando(false);
    }
  }

  const columnas: Column<Evaluacion>[] = [
    { key: "elemento", header: "Lugar o ruta", value: (fila) => fila.elemento },
    { key: "emitida", header: "Fecha", value: (fila) => fila.emitida, cell: (fila) => fila.emitida.replace("T", " ") },
    { key: "calificacion", header: "Calificación", value: (fila) => fila.calificacion },
    { key: "seguridad", header: "Seguridad", value: (fila) => fila.seguridad },
    { key: "opinion", header: "Opinión", value: (fila) => fila.opinion },
    { key: "editar", header: "Acciones", sortable: false, value: () => "", cell: (fila) => (
      <Button type="button" variant="secondary" disabled={guardando} onClick={() => {
        setEdicion(fila);
        setError("");
        setAviso("");
      }}>Editar</Button>
    ) },
  ];

  return (
    <>
      <PageHeader title="Mis evaluaciones" description="Cuenta cómo fue tu recorrido y edita tu opinión durante los siete días siguientes a su emisión." />
      <PublicarEvaluacion destinos={destinos} onPublicada={(publicada) => {
        setFilas((actuales) => [publicada, ...actuales]);
        setAviso("Evaluación publicada.");
        setEdicion(null);
        setError("");
      }} />
      {aviso && <p role="status" className="mb-3 text-sm text-accent">{aviso}</p>}
      {edicion && (
        <Card className="mb-4 p-4">
          <Panel label={`Editar evaluación · ${edicion.elemento}`}>
            <form onSubmit={guardar}>
              <fieldset disabled={guardando} className="space-y-3">
                <Field label="Calificación">
                  <StarRating label="Calificación" value={edicion.calificacion}
                    onChange={(calificacion) => setEdicion({ ...edicion, calificacion })} />
                </Field>
                <Field label="Seguridad percibida">
                  <StarRating label="Seguridad percibida" value={edicion.seguridad}
                    onChange={(seguridad) => setEdicion({ ...edicion, seguridad })} />
                </Field>
                <Field label="Opinión" htmlFor="mi-evaluacion-opinion">
                  <TextArea id="mi-evaluacion-opinion" required maxLength={4000} value={edicion.opinion}
                    onChange={(event) => setEdicion({ ...edicion, opinion: event.target.value })} />
                </Field>
                {error && <p role="alert" className="text-sm text-rose-800">{error}</p>}
                <div className="flex gap-2">
                  <Button type="submit">{guardando ? "Guardando…" : "Guardar cambios"}</Button>
                  <Button type="button" variant="secondary" onClick={() => setEdicion(null)}>Cancelar</Button>
                </div>
              </fieldset>
            </form>
          </Panel>
        </Card>
      )}
      <Card className="p-4">
        <DataTable rows={filas} columns={columnas} rowKey={(fila) => String(fila.id)} pageSize={8}
          searchText={(fila) => `${fila.elemento} ${fila.opinion}`}
          emptyLabel="Todavía no tienes evaluaciones." />
      </Card>
    </>
  );
}
