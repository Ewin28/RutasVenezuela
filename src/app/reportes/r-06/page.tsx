"use client";

import { useState } from "react";
import { Field, SelectInput, TextInput } from "@/components/ui/Field";
import { ReporteOperativo } from "@/components/ui/ReporteOperativo";
import { fechaHaceDias, fechaHoy } from "@/lib/fechas";
import type { EvaluacionReporte } from "@/lib/reportes-operativos";

export default function ReporteEvaluacionesPage() {
  const [desde, setDesde] = useState(() => fechaHaceDias(29));
  const [hasta, setHasta] = useState(fechaHoy);
  const [tipo, setTipo] = useState("");

  return <ReporteOperativo<EvaluacionReporte> codigo="r-06" titulo="Evaluaciones y seguridad percibida"
    descripcion="Consulta el promedio de calificación y seguridad junto con los comentarios por ruta o hito."
    consulta={new URLSearchParams({ desde, hasta, tipo })}
    filtros={<>
      <Field label="Desde" htmlFor="r06-desde">
        <TextInput id="r06-desde" type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
      </Field>
      <Field label="Hasta" htmlFor="r06-hasta">
        <TextInput id="r06-hasta" type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
      </Field>
      <Field label="Tipo de lugar" htmlFor="r06-tipo">
        <SelectInput id="r06-tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="">Hitos y rutas</option><option>Hito</option><option>Ruta</option>
        </SelectInput>
      </Field>
    </>}
    identificador={(fila) => JSON.stringify(fila.id)}
    buscar={(fila) => `${fila.elemento} ${fila.zona} ${fila.comentarios.join(" ")}`}
    columnas={[
      { key: "tipo", header: "Tipo", value: (fila) => fila.tipo },
      { key: "elemento", header: "Lugar o ruta", value: (fila) => fila.elemento },
      { key: "zona", header: "Zona", value: (fila) => fila.zona },
      { key: "total", header: "Evaluaciones", value: (fila) => fila.total },
      { key: "calificacion", header: "Calificación (1–5)", value: (fila) => fila.calificacion },
      { key: "seguridad", header: "Seguridad (1–5)", value: (fila) => fila.seguridad },
      {
        key: "comentarios", header: "Comentarios", value: (fila) => fila.comentarios.join("\n"),
        cell: (fila) => <details className="min-w-32">
          <summary className="cursor-pointer">Ver comentarios ({fila.total})</summary>
          <ul className="mt-1 max-h-40 space-y-1 overflow-auto whitespace-pre-wrap break-words">
            {fila.comentarios.map((opinion, i) => <li key={i}>{opinion}</li>)}
          </ul>
        </details>,
      },
    ]} />;
}
