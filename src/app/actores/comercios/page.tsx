"use client";

import { CrudEntidad, type Campo } from "@/components/crud/CrudEntidad";
import { useActores } from "@/lib/useActores";

const campos: Campo[] = [
  {
    nombre: "rif",
    etiqueta: "RIF",
    tipo: "texto",
    requerido: true,
    placeholder: "J-12345678-9",
  },
  {
    nombre: "razonSocial",
    etiqueta: "Razón social",
    tipo: "texto",
    requerido: true,
    ancho: true,
  },
  {
    nombre: "categoriaComercial",
    etiqueta: "Categoría",
    tipo: "texto",
    requerido: true,
    placeholder: "restaurante",
  },
  {
    nombre: "aforo",
    etiqueta: "Aforo",
    tipo: "numero",
    requerido: true,
    min: 1,
  },
  {
    nombre: "permisoSanitario",
    etiqueta: "Permiso sanitario",
    tipo: "texto",
    soloFormulario: true,
    placeholder: "opcional",
  },
  {
    nombre: "cuentaBancaria",
    etiqueta: "Cuenta bancaria",
    tipo: "texto",
    requerido: true,
    soloFormulario: true,
  },
  {
    nombre: "horario",
    etiqueta: "Horario",
    tipo: "texto",
    requerido: true,
    ancho: true,
    placeholder: "lunes a domingo, 8:00 a 20:00",
  },
];

export default function ComerciosPage() {
  const actores = useActores();

  return (
    <CrudEntidad
      titulo="Actores: Comercios"
      descripcion="Comercios aliados con RIF, categoría, aforo, permiso sanitario, cuenta bancaria y horario. La tabla tiene paginado, búsqueda y orden por columnas."
      pista="El aforo debe ser un entero mayor o igual a 1. El permiso sanitario es opcional y el comercio solo se puede eliminar si no tiene experiencias ni cuentas de usuario asociadas."
      campos={campos}
      filas={actores.comercios}
      cargando={actores.source === "loading"}
      error={actores.source === "error" ? (actores.error ?? "") : null}
      canWrite={actores.canWrite}
      reintentar={actores.reload}
      onCreate={(body) => actores.crear("comercios", body)}
      onUpdate={(id, body) => actores.actualizar("comercios", id, body)}
      onDelete={(id) => actores.eliminar("comercios", id)}
      buscar={(fila) =>
        [
          fila.rif,
          fila.razonSocial,
          fila.categoriaComercial,
          fila.permisoSanitario,
          fila.horario,
        ].join(" ")
      }
    />
  );
}
