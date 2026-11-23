# Backend inicial — esquema PostgreSQL y API de hitos

Objetivo: levantar el inicio del backend (esquema relacional del documento, SQL a mano, API
REST y persistencia real del módulo Hito) para después profundizarlo entidad por entidad.
Rama: `main`. Entrega: commits de unidad de trabajo. Runner: `npm run db:check` y
`npm run api:check`.

## Specs

- **S1** — Esquema PostgreSQL escrito a mano para las entidades del modelo relacional que ya
  tienen pantalla: territorio (Estado, Municipio, Parroquia) y patrimonio (Categoría, Hito,
  Hito_Categoría, Hito_Horario, Evento). Sin ORM.
- **S2** — Las restricciones del ERE de ese alcance viven en la base: R01–R04, R07–R08 y
  M01–M05, M07–M08. Cada `CHECK`, clave o trigger cita el identificador de la regla.
- **S3** — `db/01_drop.sql`, `db/02_schema.sql` y `db/03_seed.sql` se aplican en orden sin
  error y dejan datos de prueba coherentes con los mockups.
- **S4** — API REST mínima: `GET /api/salud`, `GET /api/catalogos` y CRUD de hitos con la
  clave primaria compuesta. Cada alta/edición con categorías y horarios es transaccional.
- **S5** — Los errores de PostgreSQL se traducen a HTTP conservando el nombre del constraint,
  para que un rechazo se pueda rastrear hasta la regla del ERE.
- **S6** — El módulo Hito del front deja de usar memoria y persiste contra la API. Si no hay
  base, muestra datos de ejemplo con aviso y deshabilita las escrituras en vez de fingir que
  guardó.
- **S7** — El backend se puede trabajar y verificar sin PostgreSQL instalado (PGlite en WASM),
  pero la entrega sigue siendo PostgreSQL instalado.
- **S8** — Fuera de alcance por ahora: el resto de las entidades, los roles y privilegios de
  la Fase 6, los procedimientos de reportes y las pantallas que faltan del front.

## Tasks

- T1 — Esquema, semilla y verificación de restricciones en PGlite (S1–S3) — hecho, `db:check` 17/17.
- T2 — Capa de conexión, validación, manejo de errores y repositorio de hitos (S4, S5) — hecho.
- T3 — Rutas de API y cliente HTTP del front (S4, S5) — hecho, `api:check` 36/36.
- T4 — Módulo Hito persistente con degradación honesta (S6) — hecho.
- T5 — Atajo de desarrollo con PostgreSQL embebido (S7) — hecho, `dev:local --check` persiste 8 hitos.
- T6 — Documentación de esquema, API y puesta en marcha (S1–S7) — hecho.
- T7 — Siguiente iteración: Vía, Parada, Ruta, Experiencia, Credencial, Incidencia,
  Evaluación, actores y reportes (S8) — pendiente.

## Log

- **L1** (solicitud original, literal): «bueno si ya montaste lo basico del front fino, el
  backend monta el inicio del backend para luego poder trabajarlo a fondo, el frontend faltara
  pantallas ya que lo que estan en el archivo era una parte de lo que habia que hacer igual en
  el documento se especifica todo de lo que se necesita hacer pero primero solo necesitamos lo
  inicial»
- **Alcance elegido**: se implementa completo el camino de una entidad (Hito) en lugar de un
  esqueleto vacío de todas, porque así el patrón —SQL, restricciones, transacción, API,
  validación, pantalla— queda demostrado y copiable para las siguientes.
- **Clave de hito**: la tabla usa la clave compuesta del modelo. La API expone las cuatro
  partes unidas por `~` y codificadas para URL, y acepta cambios de clave con la cascada que
  ya declaran las claves foráneas (`ON UPDATE CASCADE`).
- **M03 diferida**: libre acceso si y solo si no hay horarios se valida en el `COMMIT`; de ahí
  que el alta y la edición se envuelvan en una transacción.
- **Evidencia**: `db:check` 17/17; `api:check` 36/36 (incluye alta con horarios, R03, M01,
  M05, FK real, cambio de clave con cascada, borrado y clave con acentos); `typecheck` limpio;
  `build` compila 11 páginas y 4 rutas de API dinámicas.
- **Pendiente**: no hay PostgreSQL instalado en la máquina, así que la verificación se hizo
  contra PGlite (el mismo motor PostgreSQL en WASM). Falta probar contra un servidor real y
  crear la base `rutasvenezuela` cuando se instale.
