"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Panel } from "@/components/ui/Card";
import { Field, SelectInput, TextArea } from "@/components/ui/Field";
import { SelectorCatalogo } from "@/components/ui/SelectorCatalogo";
import { StarRating } from "@/components/ui/Stars";
import { apiSend, describeApiError } from "@/lib/apiClient";
import type { DestinoEvaluable, Evaluacion } from "@/lib/seguimiento";

type Props = {
  destinos: DestinoEvaluable[];
  onPublicada: (evaluacion: Evaluacion) => void;
};

export function PublicarEvaluacion({ destinos, onPublicada }: Props) {
  const [clase, setClase] = useState<"Ruta" | "Hito">("Ruta");
  const [objetivo, setObjetivo] = useState("");
  const [calificacion, setCalificacion] = useState(0);
  const [seguridad, setSeguridad] = useState(0);
  const [opinion, setOpinion] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const opciones = destinos
    .filter((destino) => destino.clase === clase)
    .map((destino) => ({ id: destino.id, nombre: destino.nombre }));

  async function publicar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (guardando || !objetivo || !calificacion || !seguridad) return;
    setGuardando(true);
    setError("");
    try {
      const { data } = await apiSend<{ data: Evaluacion }>("/api/evaluaciones", "POST", {
        clase, objetivo, calificacion, seguridad, opinion,
      });
      onPublicada(data);
      setObjetivo("");
      setCalificacion(0);
      setSeguridad(0);
      setOpinion("");
    } catch (error) {
      setError(describeApiError(error));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Card className="mb-4 p-4">
      <Panel label="Publicar una evaluación">
        {destinos.length === 0 ? (
          <p className="text-[12px] leading-relaxed text-muted">
            Todavía no tenés un recorrido completado ni una visita registrada. Solo podés
            opinar sobre los lugares que recorriste.
          </p>
        ) : (
          <form onSubmit={publicar}>
            <fieldset disabled={guardando} className="grid items-start gap-3 lg:grid-cols-2 disabled:opacity-60">
              <div className="space-y-3">
                <Field label="Tipo de evaluación" htmlFor="mi-evaluacion-clase">
                  <SelectInput id="mi-evaluacion-clase" value={clase} onChange={(event) => {
                    setClase(event.target.value as "Ruta" | "Hito");
                    setObjetivo("");
                  }}>
                    <option value="Ruta">Ruta</option>
                    <option value="Hito">Hito</option>
                  </SelectInput>
                </Field>
                <Field label="Lugar o ruta que evaluás" htmlFor="mi-evaluacion-objetivo">
                  <SelectorCatalogo id="mi-evaluacion-objetivo" required opciones={opciones}
                    placeholder="Selecciona un lugar recorrido"
                    value={objetivo} onChange={(event) => setObjetivo(event.target.value)} />
                  <p className="mt-1 text-[10.5px] text-muted">
                    Solo aparecen los lugares con un recorrido completado o una visita registrada.
                  </p>
                </Field>
              </div>
              <div className="space-y-3">
                <Field label="Calificación">
                  <StarRating label="Calificación" value={calificacion} onChange={setCalificacion} />
                </Field>
                <Field label="Seguridad percibida">
                  <StarRating label="Seguridad percibida" value={seguridad} onChange={setSeguridad} />
                </Field>
                <Field label="Opinión" htmlFor="mi-evaluacion-nueva-opinion">
                  <TextArea id="mi-evaluacion-nueva-opinion" required maxLength={4000}
                    value={opinion} onChange={(event) => setOpinion(event.target.value)} />
                </Field>
              </div>
              {error && <p role="alert" className="text-sm text-rose-800 lg:col-span-2">{error}</p>}
              <div className="flex gap-2 lg:col-span-2">
                <Button type="submit" disabled={!objetivo || !calificacion || !seguridad || !opinion.trim()}>
                  {guardando ? "Publicando…" : "Publicar evaluación"}
                </Button>
                <Button type="button" variant="secondary" onClick={() => {
                  setObjetivo(""); setCalificacion(0); setSeguridad(0); setOpinion(""); setError("");
                }}>Limpiar</Button>
              </div>
            </fieldset>
          </form>
        )}
      </Panel>
    </Card>
  );
}
