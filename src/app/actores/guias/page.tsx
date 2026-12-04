"use client";

import { CrudEntidad, type Campo } from "@/components/crud/CrudEntidad";
import { useActores } from "@/lib/useActores";

const campos: Campo[] = [
  {
    nombre: "idGuia",
    etiqueta: "ID del guía",
    tipo: "texto",
    requerido: true,
    placeholder: "G-010",
  },
  { nombre: "rtn", etiqueta: "RTN", tipo: "texto", requerido: true },
  { nombre: "licencia", etiqueta: "Licencia", tipo: "texto", requerido: true },
  {
    nombre: "acreditacion",
    etiqueta: "Acreditación",
    tipo: "texto",
    requerido: true,
    ancho: true,
  },
  {
    nombre: "tarifaHora",
    etiqueta: "Tarifa por hora",
    tipo: "numero",
    requerido: true,
    paso: "0.01",
    min: 0,
  },
  {
    nombre: "aniosTrayectoria",
    etiqueta: "Años de trayectoria",
    tipo: "numero",
    requerido: true,
    min: 0,
  },
  {
    nombre: "zonaAsignada",
    etiqueta: "Zona asignada",
    tipo: "texto",
    requerido: true,
    ancho: true,
  },
  {
    nombre: "especialidades",
    etiqueta: "Especialidades",
    tipo: "lista",
    soloFormulario: true,
    placeholder: "historia, gastronomía",
  },
  {
    nombre: "idiomas",
    etiqueta: "Idiomas",
    tipo: "lista",
    soloFormulario: true,
    placeholder: "español, inglés",
  },
];

export default function GuiasPage() {
  const actores = useActores();

  return (
    <CrudEntidad
      titulo="Actores: Guías"
      descripcion="Guías turísticos con licencia, acreditación, tarifa, trayectoria y zona asignada. La tabla tiene paginado, búsqueda y orden por columnas."
      pista="La tarifa por hora y los años de trayectoria no pueden ser negativos. Especialidades e idiomas se separan con comas y se reemplazan completos en cada guardado."
      campos={campos}
      filas={actores.guias}
      cargando={actores.source === "loading"}
      error={actores.source === "error" ? (actores.error ?? "") : null}
      canWrite={actores.canWrite}
      reintentar={actores.reload}
      onCreate={(body) => actores.crear("guias", body)}
      onUpdate={(id, body) => actores.actualizar("guias", id, body)}
      onDelete={(id) => actores.eliminar("guias", id)}
      buscar={(fila) =>
        [
          fila.idGuia,
          fila.rtn,
          fila.licencia,
          fila.acreditacion,
          fila.zonaAsignada,
          Array.isArray(fila.especialidades) ? fila.especialidades.join(" ") : "",
          Array.isArray(fila.idiomas) ? fila.idiomas.join(" ") : "",
        ].join(" ")
      }
    />
  );
}
