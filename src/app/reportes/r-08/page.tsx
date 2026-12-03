"use client";

import { useState } from "react";
import { Field, SelectInput, TextInput } from "@/components/ui/Field";
import { ReporteOperativo } from "@/components/ui/ReporteOperativo";
import { fechaHoy } from "@/lib/fechas";
import type { ComercioReporte } from "@/lib/reportes-operativos";
import { useCatalogosReportesComerciales } from "@/lib/useCatalogosReportesComerciales";

export default function ReporteComerciosPage() {
  const [fecha, setFecha] = useState(fechaHoy);
  const [categoria, setCategoria] = useState("");
  const catalogos = useCatalogosReportesComerciales();

  return <ReporteOperativo<ComercioReporte> codigo="r-08" titulo="Comercios aliados"
    descripcion="Consulta el aforo, horario y experiencias vigentes de cada comercio en la fecha seleccionada."
    consulta={new URLSearchParams({ fecha, categoria })}
    filtros={<>
      <Field label="Fecha" htmlFor="r08-fecha">
        <TextInput id="r08-fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
      </Field>
      <Field label="Categoría comercial" htmlFor="r08-categoria">
        <SelectInput id="r08-categoria" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
          <option value="">Todas las categorías</option>
          {catalogos.data.categorias.map((s) => <option key={s}>{s}</option>)}
        </SelectInput>
        {catalogos.error && <p className="text-xs text-muted">No se pudo cargar el filtro de categorías.</p>}
      </Field>
    </>}
    identificador={(fila) => fila.rif}
    buscar={(fila) => `${fila.comercio} ${fila.rif} ${fila.categoria} ${fila.experiencias.join(" ")}`}
    columnas={[
      { key: "rif", header: "RIF", value: (fila) => fila.rif },
      { key: "comercio", header: "Comercio", value: (fila) => fila.comercio },
      { key: "categoria", header: "Categoría", value: (fila) => fila.categoria },
      { key: "aforo", header: "Aforo", value: (fila) => fila.aforo },
      { key: "horario", header: "Horario", value: (fila) => fila.horario },
      { key: "total", header: "Experiencias vigentes", value: (fila) => fila.totalExperiencias },
      {
        key: "experiencias", header: "Experiencias", value: (fila) => fila.experiencias.join("; "),
        cell: (fila) => fila.experiencias.join("; ") || "—",
      },
    ]} />;
}
