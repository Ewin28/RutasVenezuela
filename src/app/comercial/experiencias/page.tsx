"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Panel } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ActionButton, DetailGrid } from "@/components/ui/Detail";
import { EstadoCarga } from "@/components/ui/EstadoCarga";
import { Checkbox, Field, SelectInput, TextArea, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { apiSend } from "@/lib/apiClient";
import type { Experiencia, ExperienciaDatos } from "@/lib/comercial";
import { formatBs, formatDate } from "@/lib/format";
import { useComercial } from "@/lib/useComercial";
import { useForm } from "@/lib/useRows";

const vacia: ExperienciaDatos = {
  titulo: "", descripcion: "", activacion: "", vencimiento: "",
  precio: 0, cupo: 1, descuento: 0, promo: "", comercio: "", guia: "", ruta: "", hitos: [],
};
const endpoint = "/api/experiencias";

export default function ExperienciasPage() {
  const [soloVigentes, setSoloVigentes] = useState(false);

  const { filas, setFilas, catalogos, cargando, guardando, error, aviso, cargar, ejecutar } =
    useComercial<Experiencia>(soloVigentes ? `${endpoint}?vigente=true` : endpoint);
  const { values, set, setValues, load, reset } = useForm(vacia);
  const [edicion, setEdicion] = useState<number | null>(null);
  const [ficha, setFicha] = useState<Experiencia | null>(null);
  const ruta = catalogos?.rutas.find(({ id }) => id === values.ruta);
  const guias = catalogos?.guias.filter(({ id }) => ruta?.guias.includes(id)) ?? [];
  const hitos = catalogos?.hitos.filter(({ id }) => ruta?.hitos.includes(id)) ?? [];
  const bloqueado = !catalogos || cargando || guardando;

  function limpiar() {
    reset();
    setEdicion(null);
  }

  function guardar(event: FormEvent) {
    event.preventDefault();
    if (bloqueado) return;
    void ejecutar(async () => {
      const { data } = await apiSend<{ data: Experiencia }>(
        edicion ? `${endpoint}/${edicion}` : endpoint, edicion ? "PUT" : "POST", values,
      );
      setFilas((actuales) => [data, ...actuales.filter(({ id }) => id !== data.id)]);
      setFicha(data);
      limpiar();
    }, edicion ? "Cambios guardados." : "Experiencia creada.");
  }

  function borrar(experiencia: Experiencia) {
    if (!window.confirm(`¿Borrar «${experiencia.titulo}»?`)) return;
    void ejecutar(async () => {
      await apiSend(`${endpoint}/${experiencia.id}`, "DELETE");
      setFilas((actuales) => actuales.filter(({ id }) => id !== experiencia.id));
      if (ficha?.id === experiencia.id) setFicha(null);
      if (edicion === experiencia.id) limpiar();
    }, "Experiencia borrada.");
  }

  const columnas: Column<Experiencia>[] = [
    { key: "titulo", header: "Experiencia", value: (e) => e.titulo },
    { key: "ruta", header: "Ruta", value: (e) => e.nombreRuta },
    { key: "comercio", header: "Comercio", value: (e) => e.nombreComercio },
    { key: "vencimiento", header: "Vence", value: (e) => e.vencimiento, cell: (e) => formatDate(e.vencimiento) },
    { key: "cupo", header: "Cupo por credencial", value: (e) => e.cupo },
    { key: "precio", header: "Precio", value: (e) => e.precio, cell: (e) => formatBs(e.precio) },
    {
      key: "vigencia", header: "Vigencia", value: (e) => Number(e.vigente),
      cell: (e) => <Chip tone={e.vigente ? "success" : "default"}>
        {e.vigente ? "Vigente" : catalogos && e.activacion > catalogos.hoy ? "Programada" : "Vencida"}
      </Chip>,
    },
    {
      key: "acciones", header: "Acciones", sortable: false, value: () => "",
      cell: (e) => (
        <div className="flex gap-2">
          <ActionButton onClick={() => setFicha(e)}>Ver</ActionButton>
          <ActionButton disabled={bloqueado} onClick={() => { load(e); setEdicion(e.id); setFicha(null); }}>Editar</ActionButton>
          <ActionButton disabled={bloqueado} tone="danger" onClick={() => borrar(e)}>Borrar</ActionButton>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Experiencias promocionales" description="Crea promociones para hitos de una ruta y define el cupo por grupo." />
      <EstadoCarga cargando={cargando} error={error} aviso={aviso}
        reintentar={!catalogos ? () => void cargar() : undefined} />
      <Card className="p-4">
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,330px)_minmax(0,1fr)]">
          <Panel label={edicion ? "Editar experiencia" : "Nueva experiencia"}>
            <form onSubmit={guardar}>
              <fieldset disabled={bloqueado} className="min-w-0 space-y-2.5 disabled:opacity-60">
                <Field label="Título" htmlFor="exp-titulo">
                  <TextInput id="exp-titulo" required maxLength={120} value={values.titulo}
                    onChange={(e) => set("titulo", e.target.value)} />
                </Field>
                <Field label="Descripción" htmlFor="exp-descripcion">
                  <TextArea id="exp-descripcion" required rows={2} maxLength={4000} value={values.descripcion}
                    onChange={(e) => set("descripcion", e.target.value)} />
                </Field>
                <Field label="Ruta" htmlFor="exp-ruta">
                  <SelectInput id="exp-ruta" required value={values.ruta}
                    onChange={(e) => setValues({ ...values, ruta: e.target.value, guia: "", hitos: [] })}>
                    <option value="">Selecciona una ruta</option>
                    {catalogos?.rutas.map(({ id, nombre, guias, hitos }) => (
                      <option key={id} value={id} disabled={!guias.length || !hitos.length}>{nombre}</option>
                    ))}
                  </SelectInput>
                  <p className="text-[10px] text-muted-soft">La ruta necesita un guía asignado y al menos un hito.</p>
                </Field>
                <Field label="Guía" htmlFor="exp-guia">
                  <SelectInput id="exp-guia" required disabled={!ruta} value={values.guia}
                    onChange={(e) => set("guia", e.target.value)}>
                    <option value="">Selecciona un guía</option>
                    {guias.map(({ id, nombre }) => <option key={id} value={id}>{nombre}</option>)}
                  </SelectInput>
                </Field>
                <Field label="Comercio" htmlFor="exp-comercio">
                  <SelectInput id="exp-comercio" required value={values.comercio}
                    onChange={(e) => set("comercio", e.target.value)}>
                    <option value="">Selecciona un comercio</option>
                    {catalogos?.comercios.map(({ id, nombre }) => <option key={id} value={id}>{nombre}</option>)}
                  </SelectInput>
                </Field>
                <Field label="Hitos incluidos">
                  <div className="flex flex-col gap-1">
                    {hitos.map(({ id, nombre }) => (
                      <Checkbox key={id} label={nombre} checked={values.hitos.includes(id)}
                        onChange={(e) => set("hitos", e.target.checked
                          ? [...values.hitos, id] : values.hitos.filter((actual) => actual !== id))} />
                    ))}
                    {!ruta && <p className="text-[11px] text-muted-soft">Selecciona la ruta para ver sus hitos.</p>}
                  </div>
                </Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Activación" htmlFor="exp-activacion">
                    <TextInput id="exp-activacion" type="date" required value={values.activacion}
                      onChange={(e) => set("activacion", e.target.value)} />
                  </Field>
                  <Field label="Vencimiento" htmlFor="exp-vencimiento">
                    <TextInput id="exp-vencimiento" type="date" required min={values.activacion || undefined} value={values.vencimiento}
                      onChange={(e) => set("vencimiento", e.target.value)} />
                  </Field>
                  <Field label="Precio total (Bs.) · M24" htmlFor="exp-precio">
                    <TextInput id="exp-precio" type="number" required min={0} step="0.01" value={Number.isNaN(values.precio) ? "" : values.precio}
                      onChange={(e) => set("precio", e.target.valueAsNumber)} />
                  </Field>
                  <Field label="Cupo máximo por credencial · M23" htmlFor="exp-cupo">
                    <TextInput id="exp-cupo" type="number" required min={1} value={values.cupo || ""}
                      onChange={(e) => set("cupo", Number(e.target.value))} />
                  </Field>
                  <Field label="Descuento (%) · M24" htmlFor="exp-descuento">
                    <TextInput id="exp-descuento" type="number" required min={0} max={100} step="0.01" value={Number.isNaN(values.descuento) ? "" : values.descuento}
                      onChange={(e) => set("descuento", e.target.valueAsNumber)} />
                  </Field>
                  <Field label="Código promocional" htmlFor="exp-promo">
                    <TextInput id="exp-promo" maxLength={30} value={values.promo}
                      onChange={(e) => set("promo", e.target.value.toUpperCase())} />
                  </Field>
                </div>
                <div className="flex gap-2">
                  <Button type="submit" disabled={!values.hitos.length}>{edicion ? "Guardar cambios" : "Crear experiencia"}</Button>
                  <Button type="button" variant="secondary" onClick={limpiar}>Limpiar</Button>
                </div>
              </fieldset>
            </form>
          </Panel>
          <Panel label="Listado">
            <DataTable rows={filas}
              columns={columnas} rowKey={(e) => String(e.id)} pageSize={5}
              searchText={(e) => `${e.titulo} ${e.nombreRuta} ${e.nombreComercio} ${e.promo}`}
              searchPlaceholder="Buscar experiencia, ruta o comercio…"
              filters={<Checkbox label="Solo vigentes" checked={soloVigentes}
                onChange={(e) => setSoloVigentes(e.target.checked)} />} />
            {ficha && (
              <div className="mt-4 border-t border-line pt-3">
                <Panel label={ficha.titulo}>
                  <p className="mb-3 whitespace-pre-wrap text-xs">{ficha.descripcion}</p>
                  <DetailGrid items={[
                    { label: "Ruta", value: ficha.nombreRuta },
                    { label: "Comercio", value: ficha.nombreComercio },
                    { label: "Guía", value: catalogos?.guias.find(({ id }) => id === ficha.guia)?.nombre },
                    { label: "Activación", value: formatDate(ficha.activacion) },
                    { label: "Vencimiento", value: formatDate(ficha.vencimiento) },
                    { label: "Cupo por credencial", value: ficha.cupo },
                    { label: "Descuento", value: `${ficha.descuento}%` },
                    { label: "Código promocional", value: ficha.promo },
                    { label: "Hitos", value: ficha.hitos.map((clave) =>
                      catalogos?.hitos.find(({ id }) => id === clave)?.nombre ?? clave).join(", ") },
                  ]} />
                  <Button className="mt-3" variant="secondary" onClick={() => setFicha(null)}>Cerrar ficha</Button>
                </Panel>
              </div>
            )}
          </Panel>
        </div>
      </Card>
    </>
  );
}
