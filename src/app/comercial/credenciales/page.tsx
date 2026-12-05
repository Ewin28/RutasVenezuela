"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Panel } from "@/components/ui/Card";
import { StateChip } from "@/components/ui/Chip";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ActionButton, DetailGrid } from "@/components/ui/Detail";
import { EstadoCarga } from "@/components/ui/EstadoCarga";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { apiSend } from "@/lib/apiClient";
import { ESTADOS_CREDENCIAL, type Credencial, type CredencialDatos } from "@/lib/comercial";
import { formatBs } from "@/lib/format";
import { useComercial } from "@/lib/useComercial";
import { useForm } from "@/lib/useRows";

const vacia: CredencialDatos = {
  codigo: "", visitante: "", hito: "", experiencia: null, visita: "", monto: 0, beneficiarios: 1,
};
const endpoint = "/api/credenciales";

function rutaDe(codigo: string) {
  return `${endpoint}/${encodeURIComponent(codigo)}`;
}

function fechaVisible(fecha: string | null) {
  return fecha?.replace("T", " ");
}

export default function CredencialesPage() {
  const { filas, setFilas, catalogos, experiencias, cargando, guardando, error, aviso, cargar, ejecutar } =
    useComercial<Credencial>(endpoint, true);
  const { values, set, setValues, load, reset } = useForm(vacia);
  const [edicion, setEdicion] = useState<string | null>(null);
  const [ficha, setFicha] = useState<Credencial | null>(null);
  const [validador, setValidador] = useState("");
  const [tokenEmitido, setTokenEmitido] = useState("");
  const [avisoCopia, setAvisoCopia] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");
  const [filtroExperiencia, setFiltroExperiencia] = useState("");
  const bloqueado = !catalogos || cargando || guardando;
  const experiencia = experiencias.find(({ id }) => id === values.experiencia);
  const fechaVisita = values.visita.slice(0, 10);
  const hitos = catalogos?.hitos.filter(({ id }) => !experiencia || experiencia.hitos.includes(id)) ?? [];
  const ofertasDisponibles = experiencias.filter((oferta) =>
    oferta.id === values.experiencia || (!catalogos || oferta.vencimiento >= catalogos.hoy) &&
      (!fechaVisita || (oferta.activacion <= fechaVisita && fechaVisita <= oferta.vencimiento)));
  const filtradas = filas.filter((c) => (!filtroEstado || c.estado === filtroEstado) &&
    (!filtroExperiencia || (filtroExperiencia === "directa"
      ? c.experiencia === null : String(c.experiencia) === filtroExperiencia)));

  function limpiar() {
    reset();
    setEdicion(null);
  }

  function abrirFicha(credencial: Credencial) {
    setFicha(credencial);
    setValidador("");
  }

  function actualizar(credencial: Credencial) {
    setFilas((actuales) => [credencial, ...actuales.filter(({ codigo }) => codigo !== credencial.codigo)]);
    abrirFicha(credencial);
  }

  function guardar(event: FormEvent) {
    event.preventDefault();
    if (bloqueado) return;
    void ejecutar(async () => {
      const { data, token } = await apiSend<{ data: Credencial; token?: string }>(
        edicion ? rutaDe(edicion) : endpoint, edicion ? "PUT" : "POST", values,
      );
      actualizar(data);
      setTokenEmitido(token ?? "");
      setAvisoCopia("");
      limpiar();
    }, edicion ? "Cambios guardados." : "Credencial emitida.");
  }

  function actuar(accion: "canjear" | "cancelar") {
    if (!ficha || bloqueado || (accion === "canjear" && !validador)) return;
    if (accion === "cancelar" && !window.confirm(`¿Cancelar la credencial ${ficha.codigo}?`)) return;
    void ejecutar(async () => {
      const { data } = await apiSend<{ data: Credencial }>(rutaDe(ficha.codigo), "PATCH",
        accion === "canjear" ? { accion, validador } : { accion });
      actualizar(data);
      if (edicion === ficha.codigo) limpiar();
    }, accion === "canjear" ? "Credencial canjeada." : "Credencial cancelada.");
  }

  function borrar(credencial: Credencial) {
    if (!window.confirm(`¿Borrar la credencial cancelada ${credencial.codigo}?`)) return;
    void ejecutar(async () => {
      await apiSend(rutaDe(credencial.codigo), "DELETE");
      setFilas((actuales) => actuales.filter(({ codigo }) => codigo !== credencial.codigo));
      if (ficha?.codigo === credencial.codigo) setFicha(null);
    }, "Credencial borrada.");
  }

  const columnas: Column<Credencial>[] = [
    { key: "codigo", header: "Código", value: (c) => c.codigo },
    { key: "visitante", header: "Visitante", value: (c) => c.nombreVisitante },
    { key: "hito", header: "Hito", value: (c) => c.nombreHito },
    { key: "experiencia", header: "Experiencia", value: (c) => c.tituloExperiencia ?? "Visita directa" },
    { key: "visita", header: "Visita", value: (c) => c.visita, cell: (c) => fechaVisible(c.visita) },
    { key: "estado", header: "Estado", value: (c) => c.estado, cell: (c) => <StateChip value={c.estado} /> },
    { key: "monto", header: "Monto", value: (c) => c.monto, cell: (c) => formatBs(c.monto) },
    {
      key: "acciones", header: "Acciones", sortable: false, value: () => "",
      cell: (c) => (
        <div className="flex gap-2">
          <ActionButton onClick={() => abrirFicha(c)}>Ver</ActionButton>
          {c.estado === "Emitido" && <ActionButton disabled={bloqueado} onClick={() => {
            load(c); setEdicion(c.codigo); setFicha(null);
          }}>Editar</ActionButton>}
          {c.estado === "Cancelado" && (
            <ActionButton disabled={bloqueado} tone="danger" onClick={() => borrar(c)}>Borrar</ActionButton>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Credenciales digitales" description="Emite, consulta, cancela y canjea pases de visita." />
      <div className="mb-4">
        <Link className="text-sm text-link hover:underline" href="/comercial/verificar">Verificar un código firmado</Link>
      </div>
      {tokenEmitido && (
        <Card className="mb-4 max-w-xl space-y-2 p-4">
          <Field label="Código firmado para el visitante" htmlFor="credencial-emitida">
            <TextArea id="credencial-emitida" rows={3} readOnly spellCheck={false} value={tokenEmitido} />
          </Field>
          <p className="text-xs text-ink-soft">Cópialo antes de cerrar. El código firmado se entrega una vez, al emitir.</p>
          <div className="flex gap-2">
            <Button type="button" onClick={async () => {
              try {
                await navigator.clipboard.writeText(tokenEmitido);
                setAvisoCopia("Código copiado.");
              } catch {
                setAvisoCopia("Selecciona el código para copiarlo manualmente.");
              }
            }}>Copiar código</Button>
            <Button type="button" variant="secondary" onClick={() => { setTokenEmitido(""); setAvisoCopia(""); }}>Cerrar</Button>
          </div>
          {avisoCopia && <p role="status" className="text-xs">{avisoCopia}</p>}
        </Card>
      )}
      <EstadoCarga cargando={cargando} error={error} aviso={aviso}
        reintentar={!catalogos ? () => void cargar() : undefined} />
      <Card className="p-4">
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,330px)_minmax(0,1fr)]">
          <Panel label={edicion ? "Editar credencial" : "Emitir credencial"}>
            <form onSubmit={guardar}>
              <fieldset disabled={bloqueado} className="min-w-0 space-y-2.5 disabled:opacity-60">
                <Field label="Código" htmlFor="cre-codigo">
                  <TextInput id="cre-codigo" required readOnly={!!edicion} maxLength={40}
                    placeholder="CR-88421" value={values.codigo}
                    onChange={(e) => set("codigo", e.target.value.toUpperCase())} />
                </Field>
                <Field label="Visitante" htmlFor="cre-visitante">
                  <SelectInput id="cre-visitante" required value={values.visitante}
                    onChange={(e) => set("visitante", e.target.value)}>
                    <option value="">Selecciona un visitante</option>
                    {catalogos?.visitantes.map(({ id, nombre }) => <option key={id} value={id}>{nombre}</option>)}
                  </SelectInput>
                </Field>
                <Field label="Fecha y hora de visita (Caracas)" htmlFor="cre-fecha">
                  <TextInput id="cre-fecha" type="datetime-local" required
                    min={catalogos ? `${catalogos.hoy}T00:00` : undefined}
                    value={values.visita} onChange={(e) => set("visita", e.target.value)} />
                </Field>
                <Field label="Experiencia (opcional)" htmlFor="cre-experiencia">
                  <SelectInput id="cre-experiencia" value={values.experiencia ?? ""} onChange={(e) => {
                    const oferta = experiencias.find(({ id }) => String(id) === e.target.value);
                    setValues({ ...values, experiencia: oferta?.id ?? null,
                      hito: !oferta || oferta.hitos.includes(values.hito) ? values.hito : "" });
                  }}>
                    <option value="">Visita directa</option>
                    {ofertasDisponibles.map(({ id, titulo }) => <option key={id} value={id}>{titulo}</option>)}
                  </SelectInput>
                </Field>
                <Field label="Hito reservado" htmlFor="cre-hito">
                  <SelectInput id="cre-hito" required value={values.hito} onChange={(e) => set("hito", e.target.value)}>
                    <option value="">Selecciona un hito</option>
                    {hitos.map(({ id, nombre }) => <option key={id} value={id}>{nombre}</option>)}
                  </SelectInput>
                </Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Monto (Bs.)" htmlFor="cre-monto">
                    <TextInput id="cre-monto" required type="number" min={0} step="0.01"
                      value={Number.isNaN(values.monto) ? "" : values.monto}
                      onChange={(e) => set("monto", e.target.valueAsNumber)} />
                  </Field>
                  <Field label="Beneficiarios" htmlFor="cre-beneficiarios">
                    <TextInput id="cre-beneficiarios" required type="number" min={1} max={experiencia?.cupo}
                      value={values.beneficiarios || ""} onChange={(e) => set("beneficiarios", Number(e.target.value))} />
                  </Field>
                </div>
                <div className="flex gap-2">
                  <Button type="submit">{edicion ? "Guardar cambios" : "Emitir credencial"}</Button>
                  <Button type="button" variant="secondary" onClick={limpiar}>Limpiar</Button>
                </div>
              </fieldset>
            </form>
          </Panel>
          <Panel label="Listado">
            <DataTable rows={filtradas} columns={columnas} rowKey={(c) => c.codigo} pageSize={5}
              searchText={(c) => `${c.codigo} ${c.nombreVisitante} ${c.nombreHito} ${c.tituloExperiencia ?? ""}`}
              searchPlaceholder="Buscar por código, visitante o hito…"
              filters={
                <>
                  <SelectInput aria-label="Filtrar por estado" className="w-32" value={filtroEstado}
                    onChange={(e) => setFiltroEstado(e.target.value)}>
                    <option value="">Todos los estados</option>
                    {ESTADOS_CREDENCIAL.map((estado) => <option key={estado}>{estado}</option>)}
                  </SelectInput>
                  <SelectInput aria-label="Filtrar por experiencia" className="w-40" value={filtroExperiencia}
                    onChange={(e) => setFiltroExperiencia(e.target.value)}>
                    <option value="">Todas las experiencias</option>
                    <option value="directa">Visita directa</option>
                    {experiencias.map(({ id, titulo }) => <option key={id} value={id}>{titulo}</option>)}
                  </SelectInput>
                </>
              } />
            {ficha && (
              <div className="mt-4 border-t border-line pt-3">
                <Panel label={`Credencial · ${ficha.codigo}`}>
                  <DetailGrid items={[
                    { label: "Estado", value: <StateChip value={ficha.estado} /> },
                    { label: "Visitante", value: ficha.nombreVisitante },
                    { label: "Hito reservado", value: ficha.nombreHito },
                    { label: "Experiencia", value: ficha.tituloExperiencia ?? "Visita directa" },
                    { label: "Fecha de visita", value: fechaVisible(ficha.visita) },
                    { label: "Monto", value: formatBs(ficha.monto) },
                    { label: "Beneficiarios", value: ficha.beneficiarios },
                    ...(ficha.canje ? [
                      { label: "Fecha de canje", value: fechaVisible(ficha.canje) },
                      { label: "Validador", value: catalogos?.validadores.find(({ id }) => id === ficha.validador)?.nombre ?? ficha.validador },
                    ] : []),
                  ]} />
                  {ficha.estado === "Emitido" && (
                    <div className="mt-3 max-w-xs">
                      <Field label="Validador del canje" htmlFor="cre-validador">
                        <SelectInput id="cre-validador" disabled={bloqueado} value={validador}
                          onChange={(e) => setValidador(e.target.value)}>
                          <option value="">Selecciona un validador</option>
                          {catalogos?.validadores.map(({ id, nombre }) => <option key={id} value={id}>{nombre}</option>)}
                        </SelectInput>
                      </Field>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Button type="button" disabled={bloqueado || !validador}
                          onClick={() => actuar("canjear")}>Canjear</Button>
                        <Button type="button" variant="secondary" disabled={bloqueado}
                          onClick={() => actuar("cancelar")}>Cancelar credencial</Button>
                      </div>
                    </div>
                  )}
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
