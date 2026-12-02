"use client";

import { CrudEntidad, type Campo } from "@/components/crud/CrudEntidad";
import { TIPOS_VALIDADOR } from "@/lib/actores-constantes";
import { useActores } from "@/lib/useActores";

const campos: Campo[] = [
  {
    nombre: "idValidador",
    etiqueta: "ID del validador",
    tipo: "texto",
    requerido: true,
    placeholder: "VAL-010",
  },
  {
    nombre: "tipo",
    etiqueta: "Tipo",
    tipo: "select",
    requerido: true,
    inicial: "COMERCIO",
    opciones: () => TIPOS_VALIDADOR.map((valor) => ({ valor, etiqueta: valor })),
  },
  {
    nombre: "rifComercio",
    etiqueta: "Comercio",
    tipo: "select",
    requerido: true,
    ancho: true,
    ocultoSi: (valores) => valores.tipo !== "COMERCIO",
    opciones: (catalogos) => catalogos.comercios ?? [],
  },
  {
    nombre: "idGuia",
    etiqueta: "Guía",
    tipo: "select",
    requerido: true,
    ancho: true,
    ocultoSi: (valores) => valores.tipo !== "GUIA",
    opciones: (catalogos) => catalogos.guias ?? [],
  },
];

export default function ValidadoresPage() {
  const actores = useActores();

  const catalogos = {
    comercios: actores.catalogos.comercios.map((opcion) => ({
      valor: opcion.id,
      etiqueta: opcion.etiqueta,
    })),
    guias: actores.catalogos.guias.map((opcion) => ({
      valor: opcion.id,
      etiqueta: opcion.etiqueta,
    })),
  };

  return (
    <CrudEntidad
      titulo="Actores: Validadores"
      descripcion="Validadores que acreditan experiencias: un validador es de comercio o de guía, nunca de ambos. La tabla tiene paginado, búsqueda y orden por columnas."
      pista="Al elegir el tipo se habilita la referencia correspondiente y se envía solo esa: un validador de comercio no lleva guía y uno de guía no lleva comercio (T11)."
      campos={campos}
      filas={actores.validadores}
      catalogos={catalogos}
      cargando={actores.source === "loading"}
      error={actores.source === "error" ? (actores.error ?? "") : null}
      canWrite={actores.canWrite}
      reintentar={actores.reload}
      onCreate={(body) => actores.crear("validadores", body)}
      onUpdate={(id, body) => actores.actualizar("validadores", id, body)}
      onDelete={(id) => actores.eliminar("validadores", id)}
      buscar={(fila) => [fila.idValidador, fila.tipo, fila.etiqueta].join(" ")}
      columnasExtra={[
        { clave: "etiqueta", etiqueta: "Referencia", valor: (fila) => String(fila.etiqueta ?? "") },
      ]}
    />
  );
}
