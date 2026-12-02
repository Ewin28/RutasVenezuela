"use client";

import { CrudEntidad, type Campo } from "@/components/crud/CrudEntidad";
import { NIVELES_TERRITORIALES } from "@/lib/actores-constantes";
import { useActores } from "@/lib/useActores";

const campos: Campo[] = [
  {
    nombre: "rif",
    etiqueta: "RIF",
    tipo: "texto",
    requerido: true,
    placeholder: "G-20000000-1",
  },
  {
    nombre: "denominacion",
    etiqueta: "Denominación",
    tipo: "texto",
    requerido: true,
    ancho: true,
  },
  {
    nombre: "nivelTerritorial",
    etiqueta: "Nivel territorial",
    tipo: "select",
    requerido: true,
    inicial: "nacional",
    opciones: () =>
      NIVELES_TERRITORIALES.map((valor) => ({ valor, etiqueta: valor })),
  },
  {
    nombre: "funcionarioEnlace",
    etiqueta: "Funcionario de enlace",
    tipo: "texto",
    requerido: true,
  },
  {
    nombre: "decretoAdscripcion",
    etiqueta: "Decreto de adscripción",
    tipo: "texto",
    requerido: true,
    ancho: true,
  },
];

export default function InstitucionesPage() {
  const actores = useActores();

  return (
    <CrudEntidad
      titulo="Actores: Instituciones"
      descripcion="Instituciones públicas con RIF, nivel territorial, funcionario de enlace y decreto de adscripción. La tabla tiene paginado, búsqueda y orden por columnas."
      pista="El nivel territorial debe ser nacional, estadal, municipal o parroquial. Una institución solo se puede eliminar si no tiene incidencias ni cuentas de usuario asociadas."
      campos={campos}
      filas={actores.instituciones}
      cargando={actores.source === "loading"}
      error={actores.source === "error" ? (actores.error ?? "") : null}
      canWrite={actores.canWrite}
      reintentar={actores.reload}
      onCreate={(body) => actores.crear("instituciones", body)}
      onUpdate={(id, body) => actores.actualizar("instituciones", id, body)}
      onDelete={(id) => actores.eliminar("instituciones", id)}
      buscar={(fila) =>
        [
          fila.rif,
          fila.denominacion,
          fila.nivelTerritorial,
          fila.funcionarioEnlace,
          fila.decretoAdscripcion,
        ].join(" ")
      }
    />
  );
}
