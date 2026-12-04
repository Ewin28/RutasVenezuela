"use client";

import { CrudEntidad, type Campo } from "@/components/crud/CrudEntidad";
import { TIPOS_USUARIO } from "@/lib/actores-constantes";
import { useActores } from "@/lib/useActores";

const campos: Campo[] = [
  {
    nombre: "idUsuario",
    etiqueta: "ID del usuario",
    tipo: "texto",
    requerido: true,
    placeholder: "USR-010",
  },
  {
    nombre: "tipo",
    etiqueta: "Tipo",
    tipo: "select",
    requerido: true,
    inicial: "VISITANTE",
    opciones: () => TIPOS_USUARIO.map((valor) => ({ valor, etiqueta: valor })),
  },
  {
    nombre: "contrasena",
    etiqueta: "Contraseña",
    tipo: "password",
    requerido: true,
    ancho: true,
    placeholder: "mínimo 6 caracteres",
  },
  {
    nombre: "rifComercio",
    etiqueta: "Comercio",
    tipo: "select",
    requerido: true,
    ancho: true,
    soloFormulario: true,
    ocultoSi: (valores) => valores.tipo !== "COMERCIO",
    opciones: (catalogos) => catalogos.comercios ?? [],
  },
  {
    nombre: "idGuia",
    etiqueta: "Guía",
    tipo: "select",
    requerido: true,
    ancho: true,
    soloFormulario: true,
    ocultoSi: (valores) => valores.tipo !== "GUIA",
    opciones: (catalogos) => catalogos.guias ?? [],
  },
  {
    nombre: "nroDocumento",
    etiqueta: "Visitante",
    tipo: "select",
    requerido: true,
    ancho: true,
    soloFormulario: true,
    ocultoSi: (valores) => valores.tipo !== "VISITANTE",
    opciones: (catalogos) => catalogos.visitantes ?? [],
  },
  {
    nombre: "rifInstitucion",
    etiqueta: "Institución",
    tipo: "select",
    requerido: true,
    ancho: true,
    soloFormulario: true,
    ocultoSi: (valores) => valores.tipo !== "INSTITUCION",
    opciones: (catalogos) => catalogos.instituciones ?? [],
  },
];

export default function UsuariosPage() {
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
    visitantes: actores.catalogos.visitantes.map((opcion) => ({
      valor: opcion.id,
      etiqueta: opcion.etiqueta,
    })),
    instituciones: actores.catalogos.instituciones.map((opcion) => ({
      valor: opcion.id,
      etiqueta: opcion.etiqueta,
    })),
  };

  return (
    <CrudEntidad
      titulo="Actores: Usuarios"
      descripcion="Cuentas de la aplicación asociadas a un comercio, guía, visitante o institución. La tabla tiene paginado, búsqueda y orden por columnas."
      pista="La contraseña se guarda cifrada y nunca se devuelve por la API. Al editar, dejala vacía para conservar la actual; el tipo decide cuál de las cuatro referencias se envía (T09)."
      campos={campos}
      filas={actores.usuarios}
      catalogos={catalogos}
      cargando={actores.source === "loading"}
      error={actores.source === "error" ? (actores.error ?? "") : null}
      canWrite={actores.canWrite}
      reintentar={actores.reload}
      onCreate={(body) => actores.crear("usuarios", body)}
      onUpdate={(id, body) => actores.actualizar("usuarios", id, body)}
      onDelete={(id) => actores.eliminar("usuarios", id)}
      buscar={(fila) =>
        [
          fila.idUsuario,
          fila.tipo,
          fila.etiqueta,
          fila.rifComercio,
          fila.idGuia,
          fila.nroDocumento,
          fila.rifInstitucion,
        ]
          .filter(Boolean)
          .join(" ")
      }
      columnasExtra={[
        {
          clave: "actor",
          etiqueta: "Actor",
          valor: (fila) => {
            const etiqueta = String(fila.etiqueta ?? "");
            const referencia = String(
              fila.rifComercio ??
                fila.idGuia ??
                fila.nroDocumento ??
                fila.rifInstitucion ??
                "",
            );
            return [etiqueta, referencia].filter(Boolean).join(" · ");
          },
        },
      ]}
    />
  );
}
