"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Hint } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ActionButton } from "@/components/ui/Detail";
import { EstadoCarga } from "@/components/ui/EstadoCarga";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";

export type Fila = Record<string, unknown>;
export type Opcion = { valor: string; etiqueta: string };
export type Resultado = { ok: boolean; message?: string };

export type Campo = {
  nombre: string;
  etiqueta: string;
  tipo: "texto" | "numero" | "fecha" | "password" | "select" | "area" | "lista";
  opciones?: (catalogos: Record<string, Opcion[]>) => Opcion[];
  requerido?: boolean;
  ocultoSi?: (valores: Record<string, string>) => boolean;
  soloFormulario?: boolean;
  inicial?: string;
  placeholder?: string;
  paso?: string;
  min?: number;
  max?: number;
  ancho?: boolean;
};

export type ColumnaExtra = {
  clave: string;
  etiqueta: string;
  valor: (fila: Fila) => string | number;
};

type Props = {
  titulo: string;
  descripcion: string;
  pista: string;
  campos: Campo[];
  filas: Fila[];
  catalogos?: Record<string, Opcion[]>;
  cargando: boolean;
  error: string | null;
  canWrite: boolean;
  reintentar: () => void;
  onCreate: (body: Record<string, unknown>) => Promise<Resultado>;
  onUpdate: (id: string, body: Record<string, unknown>) => Promise<Resultado>;
  onDelete: (id: string) => Promise<Resultado>;
  buscar: (fila: Fila) => string;
  columnasExtra?: ColumnaExtra[];
};

function valoresIniciales(campos: Campo[]): Record<string, string> {
  return Object.fromEntries(campos.map((campo) => [campo.nombre, campo.inicial ?? ""]));
}

function valoresDeFila(campos: Campo[], fila: Fila): Record<string, string> {
  const valores: Record<string, string> = {};
  for (const campo of campos) {
    const valor = fila[campo.nombre];
    if (campo.tipo === "password") {
      valores[campo.nombre] = "";
    } else if (Array.isArray(valor)) {
      valores[campo.nombre] = valor.join(", ");
    } else {
      valores[campo.nombre] = valor === null || valor === undefined ? "" : String(valor);
    }
  }
  return valores;
}

function aCuerpo(campos: Campo[], valores: Record<string, string>): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  for (const campo of campos) {
    if (campo.ocultoSi?.(valores)) continue;
    const bruto = (valores[campo.nombre] ?? "").trim();
    if (campo.tipo === "numero") {
      body[campo.nombre] = bruto === "" ? undefined : Number(bruto);
    } else if (campo.tipo === "lista") {
      body[campo.nombre] =
        bruto === ""
          ? []
          : bruto
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean);
    } else if (campo.tipo === "password") {
      if (bruto !== "") body[campo.nombre] = bruto;
    } else {
      body[campo.nombre] = bruto === "" ? undefined : bruto;
    }
  }
  return body;
}

/**
 * Formulario y tabla para una entidad con CRUD completo. Las pantallas aportan
 * la configuración de campos y las funciones que hablan con su hook; así las
 * seis entidades de actores y las dos de patrimonio comparten el mismo
 * comportamiento de paginado, búsqueda y orden por columnas (S6).
 */
export function CrudEntidad({
  titulo,
  descripcion,
  pista,
  campos,
  filas,
  catalogos = {},
  cargando,
  error,
  canWrite,
  reintentar,
  onCreate,
  onUpdate,
  onDelete,
  buscar,
  columnasExtra = [],
}: Props) {
  const [valores, setValores] = useState<Record<string, string>>(() =>
    valoresIniciales(campos),
  );
  const [editing, setEditing] = useState<string | null>(null);

  function editar(fila: Fila) {
    setEditing(String(fila.id));
    setValores(valoresDeFila(campos, fila));
  }

  function cancelar() {
    setEditing(null);
    setValores(valoresIniciales(campos));
  }

  async function guardar(event: FormEvent) {
    event.preventDefault();
    const body = aCuerpo(campos, valores);
    const resultado = editing ? await onUpdate(editing, body) : await onCreate(body);
    if (resultado.ok) cancelar();
  }

  const faltantes = campos.filter(
    (campo) =>
      !campo.ocultoSi?.(valores) &&
      campo.requerido &&
      (valores[campo.nombre] ?? "").trim() === "" &&
      !(campo.tipo === "password" && Boolean(editing)),
  );

  const columnas: Column<Fila>[] = [
    ...campos
      .filter((campo) => campo.tipo !== "password" && !campo.soloFormulario)
      .map((campo) => ({
        key: campo.nombre,
        header: campo.etiqueta,
        align: campo.tipo === "numero" ? ("right" as const) : undefined,
        value: (fila: Fila) => {
          const valor = fila[campo.nombre];
          if (campo.tipo === "numero") {
            return typeof valor === "number" ? valor : Number(valor ?? 0);
          }
          if (Array.isArray(valor)) return valor.join(", ");
          return valor === null || valor === undefined ? "" : String(valor);
        },
      })),
    ...columnasExtra.map((columna) => ({
      key: columna.clave,
      header: columna.etiqueta,
      value: columna.valor,
    })),
    {
      key: "acciones",
      header: "Acciones",
      sortable: false,
      value: () => "",
      cell: (fila: Fila) => (
        <div className="flex gap-1">
          <ActionButton onClick={() => editar(fila)} disabled={!canWrite}>
            Editar
          </ActionButton>
          <ActionButton
            tone="danger"
            disabled={!canWrite}
            onClick={() => void onDelete(String(fila.id))}
          >
            Borrar
          </ActionButton>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader title={titulo} description={descripcion} />

      <EstadoCarga
        cargando={cargando}
        error={error ?? ""}
        aviso=""
        reintentar={reintentar}
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        <Card className="h-fit p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
              {editing ? "Editando registro" : "Nuevo registro"}
            </p>
            {editing ? (
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800 ring-1 ring-amber-200">
                En edición
              </span>
            ) : null}
          </div>

          <form onSubmit={guardar} className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              {campos.map((campo) => {
                if (campo.ocultoSi?.(valores)) return null;
                const id = `campo-${campo.nombre}`;
                const opciones = campo.opciones?.(catalogos) ?? [];
                const valor = valores[campo.nombre] ?? "";

                return (
                  <Field
                    key={campo.nombre}
                    label={campo.etiqueta}
                    htmlFor={id}
                    className={campo.ancho ? "col-span-2" : undefined}
                  >
                    {campo.tipo === "select" ? (
                      <SelectInput
                        id={id}
                        value={valor}
                        onChange={(event) =>
                          setValores((actual) => ({
                            ...actual,
                            [campo.nombre]: event.target.value,
                          }))
                        }
                      >
                        <option value="">Seleccione…</option>
                        {opciones.map((opcion) => (
                          <option key={opcion.valor} value={opcion.valor}>
                            {opcion.etiqueta}
                          </option>
                        ))}
                      </SelectInput>
                    ) : campo.tipo === "area" ? (
                      <TextArea
                        id={id}
                        value={valor}
                        placeholder={campo.placeholder}
                        onChange={(event) =>
                          setValores((actual) => ({
                            ...actual,
                            [campo.nombre]: event.target.value,
                          }))
                        }
                      />
                    ) : (
                      <TextInput
                        id={id}
                        type={
                          campo.tipo === "numero"
                            ? "number"
                            : campo.tipo === "password"
                              ? "password"
                              : campo.tipo === "fecha"
                                ? "date"
                                : "text"
                        }
                        step={campo.paso}
                        min={campo.min}
                        max={campo.max}
                        value={valor}
                        placeholder={campo.placeholder}
                        onChange={(event) =>
                          setValores((actual) => ({
                            ...actual,
                            [campo.nombre]: event.target.value,
                          }))
                        }
                      />
                    )}
                  </Field>
                );
              })}
            </div>

            <div className="flex gap-2 pt-1">
              <Button type="submit" disabled={!canWrite || faltantes.length > 0}>
                {editing ? "Guardar cambios" : "Agregar registro"}
              </Button>
              {editing ? (
                <Button type="button" variant="secondary" onClick={cancelar}>
                  Cancelar
                </Button>
              ) : null}
            </div>
            <Hint>{pista}</Hint>
          </form>
        </Card>

        <Card className="p-5">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
            Registros
          </p>
          <div className="mt-3">
            <DataTable
              rows={filas}
              rowKey={(fila) => String(fila.id)}
              columns={columnas}
              searchText={buscar}
              searchPlaceholder="Buscar…"
              pageSize={5}
            />
          </div>
        </Card>
      </div>
    </div>
  );
}
