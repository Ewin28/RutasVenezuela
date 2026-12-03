"use client";

import { useState } from "react";
import { Chip, StateChip } from "@/components/ui/Chip";
import { Field, SelectInput } from "@/components/ui/Field";
import { ReporteOperativo } from "@/components/ui/ReporteOperativo";
import { ESTADOS_PARADA, MODALIDADES_PARADA } from "@/lib/movilidad-constantes";
import type { ParadaReporte } from "@/lib/reportes-operativos";

export default function ReporteParadasPage() {
  const [estado, setEstado] = useState("");
  const [modalidad, setModalidad] = useState("");

  return <ReporteOperativo<ParadaReporte> codigo="r-07" titulo="Estado de paradas de transporte"
    descripcion="Consulta la ubicación, el estado operativo y la vía asociada de cada parada."
    consulta={new URLSearchParams({ estado, modalidad })}
    filtros={<>
      <Field label="Estado operativo" htmlFor="r07-estado">
        <SelectInput id="r07-estado" value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option value="">Todos los estados</option>{ESTADOS_PARADA.map((s) => <option key={s}>{s}</option>)}
        </SelectInput>
      </Field>
      <Field label="Modalidad" htmlFor="r07-modalidad">
        <SelectInput id="r07-modalidad" value={modalidad} onChange={(e) => setModalidad(e.target.value)}>
          <option value="">Todas las modalidades</option>{MODALIDADES_PARADA.map((s) => <option key={s}>{s}</option>)}
        </SelectInput>
      </Field>
    </>}
    identificador={(fila) => fila.codigo}
    buscar={(fila) => `${fila.codigo} ${fila.parada} ${fila.via} ${fila.modalidad} ${fila.estado}`}
    resumen={(filas) => <div className="mt-3 flex flex-wrap gap-2" aria-label="Paradas por estado">
      {ESTADOS_PARADA.map((s) => <Chip key={s}>{s}: {filas.filter((fila) => fila.estado === s).length}</Chip>)}
    </div>}
    columnas={[
      { key: "codigo", header: "Código", value: (fila) => fila.codigo },
      { key: "parada", header: "Parada", value: (fila) => fila.parada },
      { key: "modalidad", header: "Modalidad", value: (fila) => fila.modalidad },
      { key: "estado", header: "Estado", value: (fila) => fila.estado, cell: (fila) => <StateChip value={fila.estado} /> },
      { key: "via", header: "Vía", value: (fila) => fila.via },
      { key: "estadoVia", header: "Estado de la vía", value: (fila) => fila.estadoVia },
      { key: "latitud", header: "Latitud", value: (fila) => fila.latitud },
      { key: "longitud", header: "Longitud", value: (fila) => fila.longitud },
      { key: "elevacion", header: "Elevación (m)", value: (fila) => fila.elevacion ?? "" },
    ]} />;
}
