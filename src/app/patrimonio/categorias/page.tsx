"use client";

import { CrudEntidad, type Campo } from "@/components/crud/CrudEntidad";
import { useCategorias } from "@/lib/useCategorias";

const campos: Campo[] = [
  {
    nombre: "nombre",
    etiqueta: "Nombre de la categoría",
    tipo: "texto",
    requerido: true,
    placeholder: "Arquitectura colonial",
  },
  {
    nombre: "descripcion",
    etiqueta: "Descripción",
    tipo: "area",
    ancho: true,
    placeholder: "Qué agrupa esta categoría",
  },
];

export default function CategoriasPage() {
  const categorias = useCategorias();

  return (
    <CrudEntidad
      titulo="Patrimonio: Categorías"
      descripcion="Categorías en las que se clasifican los hitos turísticos. La tabla tiene paginado, búsqueda y orden por columnas."
      pista="El nombre identifica la categoría y no se puede repetir. Solo se elimina si no tiene hitos ni rutas asociadas."
      campos={campos}
      filas={categorias.categorias as unknown as Record<string, unknown>[]}
      cargando={categorias.source === "loading"}
      error={categorias.source === "error" ? (categorias.error ?? "") : null}
      canWrite={categorias.canWrite}
      reintentar={categorias.reload}
      onCreate={(body) => categorias.crear(body)}
      onUpdate={(id, body) => categorias.actualizar(id, body)}
      onDelete={(id) => categorias.eliminar(id)}
      buscar={(fila) => [fila.nombre, fila.descripcion].join(" ")}
      columnasExtra={[
        { clave: "hitos", etiqueta: "Hitos", valor: (fila) => Number(fila.hitos ?? 0) },
        { clave: "rutas", etiqueta: "Rutas", valor: (fila) => Number(fila.rutas ?? 0) },
      ]}
    />
  );
}
