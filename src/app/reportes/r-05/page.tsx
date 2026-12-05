"use client";

import { useState } from "react";
import { Panel } from "@/components/ui/Card";
import { Field, TextInput } from "@/components/ui/Field";
import { ReporteOperativo } from "@/components/ui/ReporteOperativo";
import { SelectorCatalogo } from "@/components/ui/SelectorCatalogo";
import { fechaHoy } from "@/lib/fechas";
import { formatBs, formatDate } from "@/lib/format";
import type { ExperienciaReporte } from "@/lib/reportes-operativos";
import { useCatalogosReportesComerciales } from "@/lib/useCatalogosReportesComerciales";

const instante = (fecha: string) => Date.parse(`${fecha}T00:00:00Z`);

function LineaDeTiempo({ filas }: { filas: ExperienciaReporte[] }) {
  const inicio = Math.min(...filas.map((fila) => instante(fila.inicio)));
  const fin = Math.max(...filas.map((fila) => instante(fila.fin)));
  const rango = fin - inicio;

  return (
    <div className="mt-4">
      <Panel label="Línea de tiempo de vigencia">
        <div className="space-y-2">
          {filas.map((fila) => {
            const inicioRelativo = 100 * (instante(fila.inicio) - inicio) / rango;
            const ancho = 100 * (instante(fila.fin) - instante(fila.inicio)) / rango;
            return (
              <div key={fila.id} className="grid grid-cols-[minmax(0,180px)_1fr] items-center gap-3">
                <p className="truncate text-[11px] text-ink-soft" title={fila.experiencia}>{fila.experiencia}</p>
                <div className="relative h-4 rounded-sm bg-canvas" aria-label={`Del ${fila.inicio} al ${fila.fin}`}>
                  <div className="absolute h-4 rounded-sm bg-accent/80"
                    style={{ left: `${inicioRelativo}%`, width: `${ancho}%` }} />
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-2 flex justify-between border-t border-line pt-1 text-[10px] text-muted">
          {[inicio, fin].map((valor) => <span key={valor}>{formatDate(new Date(valor).toISOString().slice(0, 10))}</span>)}
        </div>
      </Panel>
    </div>
  );
}

export default function ReporteExperienciasPage() {
  const [desde, setDesde] = useState(fechaHoy);
  const [hasta, setHasta] = useState(fechaHoy);
  const [comercio, setComercio] = useState("");
  const catalogos = useCatalogosReportesComerciales();

  return <ReporteOperativo<ExperienciaReporte> codigo="r-05" titulo="Experiencias promocionales vigentes"
    descripcion="Consulta promociones que estuvieron vigentes durante el período, con cupo por grupo, precio y descuento."
    consulta={new URLSearchParams({ desde, hasta, comercio })}
    filtros={<>
      <Field label="Desde" htmlFor="r05-desde">
        <TextInput id="r05-desde" type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
      </Field>
      <Field label="Hasta" htmlFor="r05-hasta">
        <TextInput id="r05-hasta" type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
      </Field>
      <Field label="Comercio" htmlFor="r05-comercio">
        <SelectorCatalogo id="r05-comercio" opciones={catalogos.data.comercios} placeholder="Todos los comercios"
          value={comercio} onChange={(e) => setComercio(e.target.value)} />
        {catalogos.error && <p className="text-xs text-muted">No se pudo cargar el filtro de comercios.</p>}
      </Field>
    </>}
    identificador={(fila) => String(fila.id)}
    buscar={(fila) => `${fila.experiencia} ${fila.comercio} ${fila.ruta}`}
    resumen={(filas) => <LineaDeTiempo filas={filas} />}
    columnas={[
      { key: "experiencia", header: "Experiencia", value: (fila) => fila.experiencia },
      { key: "comercio", header: "Comercio", value: (fila) => fila.comercio },
      { key: "ruta", header: "Ruta", value: (fila) => fila.ruta },
      { key: "inicio", header: "Activación", value: (fila) => fila.inicio, cell: (fila) => formatDate(fila.inicio) },
      { key: "fin", header: "Vencimiento", value: (fila) => fila.fin, cell: (fila) => formatDate(fila.fin) },
      { key: "cupo", header: "Cupo por grupo", value: (fila) => fila.cupo },
      { key: "descuento", header: "Descuento (%)", value: (fila) => fila.descuento, cell: (fila) => `${fila.descuento}%` },
      { key: "precio", header: "Precio (Bs.)", value: (fila) => fila.precio, cell: (fila) => formatBs(fila.precio) },
    ]} />;
}
