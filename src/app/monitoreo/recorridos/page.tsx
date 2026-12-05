"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Card, Panel } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { EstadoCarga } from "@/components/ui/EstadoCarga";
import { Field, TextArea } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { SelectorCatalogo } from "@/components/ui/SelectorCatalogo";
import { apiGet, apiSend, describeApiError } from "@/lib/apiClient";
import type { RecorridoGuiado } from "@/lib/recorridos";
import type { CatalogosSeguimiento } from "@/lib/seguimiento";

const endpoint = "/api/recorridos/guiados";
const mostrarFecha = (fecha: string) => fecha.replace("T", " ");

export default function RecorridosPage() {
  const [catalogo, setCatalogo] = useState<CatalogosSeguimiento>();
  const [visitante, setVisitante] = useState("");
  const [ruta, setRuta] = useState("");
  const [operador, setOperador] = useState("");
  const [filas, setFilas] = useState<RecorridoGuiado[]>([]);
  const [inicio, setInicio] = useState("");
  const [token, setToken] = useState("");
  const [ocupado, setOcupado] = useState(true);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    apiGet<{ data: CatalogosSeguimiento }>("/api/seguimiento/catalogos")
      .then(({ data }) => setCatalogo(data))
      .catch((err) => setError(describeApiError(err)))
      .finally(() => setOcupado(false));
  }, []);

  const recorrido = filas.find((fila) => fila.inicio === inicio);
  const siguiente = recorrido?.hitos.find((hito) => hito.marcado === null);
  const operadores = catalogo?.reportantes.filter(({ nombre }) => !nombre.endsWith(" · Visitante")) ?? [];

  async function cambiarVisitante(documento: string) {
    setVisitante(documento);
    setInicio("");
    setToken("");
    setFilas([]);
    setError("");
    setAviso("");
    if (!documento) return;
    setOcupado(true);
    try {
      const { data } = await apiGet<{ data: RecorridoGuiado[] }>(
        `${endpoint}?visitante=${encodeURIComponent(documento)}`,
      );
      setFilas(data);
      setInicio(data[0]?.inicio ?? "");
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setOcupado(false);
    }
  }

  async function ejecutar(accion: "iniciar" | "marcar" | "cerrar") {
    setOcupado(true);
    setError("");
    setAviso("");
    try {
      const datos = accion === "iniciar" ? { ruta, operador }
        : accion === "marcar" ? { inicio, operador, orden: siguiente?.orden } : { inicio, token };
      const respuesta = await apiSend<{ data: RecorridoGuiado[]; inicio: string }>(endpoint, "POST",
        { accion, visitante, ...datos });
      setFilas(respuesta.data);
      setInicio(respuesta.inicio);
      if (accion === "cerrar") {
        setToken("");
        setAviso("Recorrido verificado. Ya se puede registrar la evaluación.");
      }
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setOcupado(false);
    }
  }

  const columnas: Column<RecorridoGuiado>[] = [
    { key: "ruta", header: "Ruta", value: (fila) => fila.ruta },
    { key: "inicio", header: "Inicio (Caracas)", value: (fila) => fila.inicio,
      cell: (fila) => mostrarFecha(fila.inicio) },
    { key: "estado", header: "Estado", value: (fila) => fila.cierre ? "Verificado" : "En curso" },
    { key: "abrir", header: "Detalle", value: () => "", sortable: false,
      cell: (fila) => <Button variant="secondary" onClick={() => { setInicio(fila.inicio); setToken(""); }}
        disabled={ocupado}>Abrir</Button> },
  ];

  return (
    <>
      <PageHeader title="Verificar recorrido" description="Registra los hitos en orden y verifica el cierre con la credencial del visitante." />
      <EstadoCarga cargando={ocupado} error={error} aviso={aviso} />
      <Card className="mb-4 p-4">
        <form className="grid gap-3 md:grid-cols-3" onSubmit={(event: FormEvent) => {
          event.preventDefault();
          if (!ocupado) void ejecutar("iniciar");
        }}>
          <Field label="Visitante" htmlFor="recorrido-visitante">
            <SelectorCatalogo id="recorrido-visitante" opciones={catalogo?.visitantes ?? []}
              required disabled={ocupado} value={visitante} onChange={(e) => void cambiarVisitante(e.target.value)} />
          </Field>
          <Field label="Ruta" htmlFor="recorrido-ruta">
            <SelectorCatalogo id="recorrido-ruta" opciones={catalogo?.rutas ?? []} required disabled={ocupado}
              value={ruta} onChange={(e) => setRuta(e.target.value)} />
          </Field>
          <Field label="Guía u operador institucional" htmlFor="recorrido-operador">
            <SelectorCatalogo id="recorrido-operador" opciones={operadores} required disabled={ocupado}
              value={operador} onChange={(e) => setOperador(e.target.value)} />
          </Field>
          <div className="md:col-span-3">
            <Button type="submit" disabled={ocupado || !visitante || !ruta || !operador}>Iniciar recorrido</Button>
          </div>
        </form>
      </Card>
      {visitante && (
        <Card className="mb-4 p-4">
          <DataTable columns={columnas} rows={filas} rowKey={(fila) => fila.inicio}
            searchText={(fila) => `${fila.ruta} ${fila.inicio} ${fila.cierre ? "Verificado" : "En curso"}`}
            searchPlaceholder="Buscar recorridos" />
        </Card>
      )}
      {recorrido && (
        <Card className="max-w-3xl p-4">
          <Panel label="Hitos del recorrido">
            <h2 className="mb-1 text-sm font-semibold">{recorrido.ruta}</h2>
            <p className="mb-3 text-xs text-ink-soft">
              Duración mínima de {recorrido.minutos} min. Cierre desde {mostrarFecha(recorrido.cierreDesde)} (Caracas).
            </p>
            <ol className="mb-4 divide-y divide-line">
              {recorrido.hitos.map((hito) => (
                <li key={hito.orden} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span>{hito.hito}</span>
                  <span className="text-xs text-ink-soft">{hito.marcado ? mostrarFecha(hito.marcado) : "Pendiente"}</span>
                </li>
              ))}
            </ol>
            {recorrido.cierre ? (
              <div className="flex flex-wrap gap-3 text-xs">
                <span>Verificado el {mostrarFecha(recorrido.cierre)}</span>
                <Link href="/comunidad/evaluaciones" className="text-link hover:underline">Ir a evaluaciones</Link>
                <Link href="/comunidad/historial" className="text-link hover:underline">Consultar historial</Link>
              </div>
            ) : siguiente ? (
              <Button disabled={ocupado || !operador} onClick={() => void ejecutar("marcar")}>
                Registrar visita a {siguiente.hito}
              </Button>
            ) : (
              <form className="space-y-3" onSubmit={(event) => {
                event.preventDefault();
                if (!ocupado) void ejecutar("cerrar");
              }}>
                <Field label="Código firmado de la credencial" htmlFor="recorrido-pase">
                  <TextArea id="recorrido-pase" required rows={2} maxLength={160} autoComplete="off" spellCheck={false}
                    value={token} disabled={ocupado} onChange={(e) => setToken(e.target.value)} />
                </Field>
                <Button type="submit" disabled={ocupado || !token.trim()}>Verificar y cerrar</Button>
              </form>
            )}
          </Panel>
        </Card>
      )}
    </>
  );
}
