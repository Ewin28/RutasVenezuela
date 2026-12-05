"use client";

import { CrudEntidad, type Campo } from "@/components/crud/CrudEntidad";
import { GRUPOS_SANGUINEOS } from "@/lib/actores-constantes";
import { useActores } from "@/lib/useActores";

const campos: Campo[] = [
  {
    nombre: "tipoDocumento",
    etiqueta: "Tipo de documento",
    tipo: "select",
    requerido: true,
    inicial: "CEDULA",
    opciones: () => [
      { valor: "CEDULA", etiqueta: "Cédula" },
      { valor: "PASAPORTE", etiqueta: "Pasaporte" },
    ],
  },
  {
    nombre: "nroDocumento",
    etiqueta: "Nro. documento",
    tipo: "texto",
    requerido: true,
    placeholder: "V-12345678",
  },
  { nombre: "nombres", etiqueta: "Nombres", tipo: "texto", requerido: true },
  { nombre: "apellidos", etiqueta: "Apellidos", tipo: "texto", requerido: true },
  {
    nombre: "paisOrigen",
    etiqueta: "País de origen",
    tipo: "texto",
    requerido: true,
    placeholder: "Venezuela",
  },
  {
    nombre: "idiomaNativo",
    etiqueta: "Idioma nativo",
    tipo: "texto",
    requerido: true,
    soloFormulario: true,
    placeholder: "español",
  },
  {
    nombre: "telefonoEmergencia",
    etiqueta: "Teléfono de emergencia",
    tipo: "texto",
    requerido: true,
    placeholder: "+58 412 000 0000",
  },
  {
    nombre: "grupoSanguineo",
    etiqueta: "Grupo sanguíneo",
    tipo: "select",
    requerido: true,
    soloFormulario: true,
    inicial: "O+",
    opciones: () => GRUPOS_SANGUINEOS.map((valor) => ({ valor, etiqueta: valor })),
  },
  {
    nombre: "accesibilidad",
    etiqueta: "Necesidades de accesibilidad",
    tipo: "lista",
    ancho: true,
    placeholder: "movilidad reducida, visión baja",
  },
];

export default function VisitantesPage() {
  const actores = useActores();

  return (
    <CrudEntidad
      titulo="Actores: Visitantes"
      descripcion="Visitantes registrados con su documento, procedencia, contacto de emergencia y necesidades de accesibilidad. La tabla tiene paginado, búsqueda y orden por columnas."
      pista="La combinación de tipo y número de documento identifica al visitante. Las necesidades de accesibilidad se separan con comas y se reemplazan completas en cada guardado."
      campos={campos}
      filas={actores.visitantes}
      cargando={actores.source === "loading"}
      error={actores.source === "error" ? (actores.error ?? "") : null}
      canWrite={actores.canWrite}
      reintentar={actores.reload}
      onCreate={(body) => actores.crear("visitantes", body)}
      onUpdate={(id, body) => actores.actualizar("visitantes", id, body)}
      onDelete={(id) => actores.eliminar("visitantes", id)}
      buscar={(fila) =>
        [
          fila.nroDocumento,
          fila.nombres,
          fila.apellidos,
          fila.paisOrigen,
          fila.idiomaNativo,
          Array.isArray(fila.accesibilidad) ? fila.accesibilidad.join(" ") : "",
        ].join(" ")
      }
    />
  );
}
