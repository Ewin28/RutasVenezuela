"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { EstadoCarga } from "@/components/ui/EstadoCarga";
import { Field, TextArea } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { apiSend, describeApiError } from "@/lib/apiClient";
import type { EventoVisitante } from "@/lib/recorridos";

type Historial = { visitante: string; eventos: EventoVisitante[] };

const columnas: Column<EventoVisitante>[] = [
  { key: "fecha", header: "Fecha (Caracas)", value: (fila) => fila.fecha, cell: (fila) => fila.fecha.replace("T", " ") },
  { key: "tipo", header: "Actividad", value: (fila) => fila.tipo },
  { key: "lugar", header: "Hito o ruta", value: (fila) => fila.lugar },
  { key: "detalle", header: "Detalle", value: (fila) => fila.detalle ?? "" },
];

export default function HistorialPage() {
  const [token, setToken] = useState("");
  const [historial, setHistorial] = useState<Historial>();
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  async function consultar(event: FormEvent) {
    event.preventDefault();
    if (ocupado) return;
    setError("");
    setHistorial(undefined);
    setOcupado(true);
    try {
      const { data } = await apiSend<{ data: Historial }>("/api/recorridos/historial", "POST", { token });
      setHistorial(data);
      setToken("");
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <>
      <PageHeader title="Historial del visitante" description="Consulta tus visitas, recorridos y evaluaciones con el código de tu credencial." />
      <Card className="mb-4 max-w-xl p-4">
        <form className="space-y-3" onSubmit={consultar}>
          <Field label="Código firmado" htmlFor="historial-credencial">
            <TextArea id="historial-credencial" required rows={2} maxLength={160} autoComplete="off" spellCheck={false}
              value={token} disabled={ocupado} onChange={(e) => { setToken(e.target.value); setHistorial(undefined); }} />
          </Field>
          <Button type="submit" disabled={ocupado || !token.trim()}>Consultar historial</Button>
        </form>
      </Card>
      <EstadoCarga cargando={ocupado} error={error} aviso="" />
      {historial && (
        <Card className="p-4">
          <h2 className="mb-3 text-sm font-semibold">{historial.visitante}</h2>
          <DataTable columns={columnas} rows={historial.eventos} rowKey={(fila) => fila.id}
            searchText={(fila) => `${fila.fecha} ${fila.tipo} ${fila.lugar} ${fila.detalle ?? ""}`}
            searchPlaceholder="Buscar en tu historial" emptyLabel="Este visitante aún no tiene actividad registrada." />
        </Card>
      )}
    </>
  );
}
