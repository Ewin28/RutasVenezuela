# Frontend — módulos y reportes de la Primera Entrega

Objetivo: montar la interfaz web local que replica los mockups de la sección 3 del documento
`docs/RutasVenezuela_Proyecto_Entrega1_v10.pdf`, sobre Next.js + TypeScript + Tailwind, con
los datos en memoria hasta conectar PostgreSQL.
Rama: `main`. Entrega: commits de unidad de trabajo en la rama. Runner: `npm run build`.

## Specs

- **S1** — Los dos PDFs de la Primera Entrega quedan versionados en `docs/`, con un índice en
  `docs/README.md` y enlace desde el `README.md` raíz.
- **S2** — Stack: Next.js (App Router) + TypeScript + Tailwind, ejecutable con `npm run dev`
  en localhost. La capa de datos se aísla en `src/lib/data/*` para reemplazarla por `pg` sin
  tocar los componentes.
- **S3** — Módulo Hito turístico (3.1): formulario con nombre, parroquia, estado operativo,
  libre acceso, latitud/longitud/elevación, categorías y horarios; listado con nombre,
  parroquia, estado, categorías, calificación promedio y acciones Ver/Editar/Borrar.
- **S4** — Módulo Ruta turística (3.2): alta de ruta fija o dinámica, duración, mejor horario,
  dificultad, guías e itinerario ordenado; listado con nombre, tipo, duración, dificultad,
  guías y acciones.
- **S5** — Módulo Incidencia (3.3): n.º de reporte, narrativa, elemento afectado, severidad,
  estado, fecha estimada y prórroga; Confirmar y Cerrar marcados como exclusivos del
  funcionario institucional.
- **S6** — Módulo Credencial digital (3.4): código, visitante, experiencia, fecha-hora de
  visita, monto, beneficiarios y estado; acciones Emitir, Canjear (validador) y Cancelar.
- **S7** — Módulo Evaluación (3.5): código, visitante, elemento evaluado, calificación, índice
  de seguridad, opinión y verificado automático; listado con calificación y seguridad.
- **S8** — Reportes R-01, R-02 y R-05 (3.6–3.8): filtros, visualización (barras, mapa de calor,
  línea de tiempo), tabla de detalle y exportación CSV.
- **S9** — Patrón de listado común: buscador, filtros, orden por columna al hacer clic en el
  encabezado, paginado y nota al pie, igual en los cinco módulos.
- **S10** — Los textos de interfaz van en español; los datos no se persisten todavía.

## Tasks

- T1 — Documentación en `docs/` (S1) — hecho, commit `39a75f5`.
- T2 — Andamiaje Next.js, sistema de diseño y shell de navegación (S2, S9) — hecho.
- T3 — Módulos Hito y Ruta (S3, S4) — hecho.
- T4 — Módulos Incidencia, Credencial y Evaluación (S5, S6, S7) — hecho.
- T5 — Reportes R-01, R-02, R-05 y panel inicial (S8, S10) — hecho.
- T6 — Conectar PostgreSQL con `pg` y SQL escrito a mano (fuera de esta entrega) — pendiente.

## Log

- **L1** (solicitud original, literal): «quiero que metas en el repositorio esos 2 documentos
  que puse del proyecto en la seccion de documentacion, y quiero que montes el front pero
  primero me tienes que consultar cual programa seria mejor usar para hacer el front y back de
  esta app, los prototipos del front estan en el documento de proyecto entrega1»
- **L2** (literal): «todo es web pero local»
- **Decisión de stack**: PostgreSQL + Next.js 16 + TypeScript + Tailwind + Recharts, SQL escrito
  a mano con `pg` (sin ORM) para que las 46 restricciones del ERE vivan en la base y no en el
  ORM. Evidencia del entorno: Node 24.16 y npm 11.13 instalados; sin PostgreSQL, Docker, PHP
  ni .NET.
- **Evidencia**: `npm run build` compila y prerenderiza las 11 rutas; las 9 rutas de la app
  responden 200 con `next start` y contienen los datos semilla esperados.
- **Pendiente**: no hay servidor PostgreSQL en la máquina, así que la app usa datos en memoria.
  Toda alta, edición y baja se refleja en el listado pero se pierde al recargar.
