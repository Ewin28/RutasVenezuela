# Base de datos — SQL del proyecto

Este directorio contiene el SQL escrito a mano del proyecto. No hay ORM: las restricciones
del ERE se implementan en la base, tal como las numera el documento
[`Restricciones del ERE y Modelo Relacional`](../docs/RutasVenezuela_Restricciones_ERE_y_Modelo_Relacionalv7.pdf).

## Scripts

Se aplican en este orden:

| Archivo | Contenido |
| --- | --- |
| `01_drop.sql` | Borra las tablas en orden inverso de dependencias. |
| `02_schema.sql` | Crea las tablas, claves, `CHECK`, índices y triggers. |
| `03_seed.sql` | Datos de prueba en una sola transacción. |

```bash
createdb -U postgres rutasvenezuela
psql -U postgres -d rutasvenezuela -v ON_ERROR_STOP=1 -f db/01_drop.sql
psql -U postgres -d rutasvenezuela -v ON_ERROR_STOP=1 -f db/02_schema.sql
psql -U postgres -d rutasvenezuela -v ON_ERROR_STOP=1 -f db/03_seed.sql
```

## Alcance de esta iteración

Tablas: `estado`, `municipio`, `parroquia`, `categoria`, `hito`, `hito_categoria`,
`hito_horario`, `evento`, `punto_anclaje`, `via`, `via_modo_permitido`, `parada`,
`parada_cercana_hito`, `visitante`, `visitante_accesibilidad`, `guia`,
`guia_especialidad`, `guia_idioma`, `comercio`, `institucion`, `validador` y `usuario`.
Los nombres de tablas, columnas y claves siguen el modelo relacional (T01–T03, T09–T11,
T19, M01–M21 y M46).

Restricciones implementadas:

| Regla | Implementación |
| --- | --- |
| R01 — latitud/longitud en rango | `ck_hito_latitud`, `ck_hito_longitud`, `ck_punto_anclaje_latitud`, `ck_punto_anclaje_longitud`, `ck_parada_latitud`, `ck_parada_longitud`. |
| R02 / M02 — estados operativos válidos | `ck_hito_estado_operativo`. |
| R03 / M03 — libre acceso si y solo si no tiene horarios | Trigger inmediato al insertar horarios + constraint trigger diferido al modificar el hito + trigger de borrado del último horario. |
| R04 / M04 — apertura anterior al cierre | `ck_hito_horario_rango`. |
| M05 — como mucho un horario por día | Clave primaria `(hito, día)`. |
| R07 / M07 — fin no anterior a inicio en eventos | `ck_evento_fechas`. |
| R08 / M08 — sin eventos en hitos cerrados permanentemente | Trigger en `evento` y trigger al cerrar el hito con eventos. |
| R09 / M09 — parámetros del punto de anclaje | `ck_punto_anclaje_escala`, `ck_punto_anclaje_radio_activacion`, `ck_punto_anclaje_azimut`, `ck_punto_anclaje_inclinacion`, `ck_punto_anclaje_rotacion`. |
| R16 / M16 — modalidades de transporte válidas | `ck_parada_modalidad`. |
| R17 / M17 — estados operativos válidos de una parada | `ck_parada_estado`. |
| R18 / M18 — tarifa, frecuencia, aforo y horario de una parada | `ck_parada_tarifa`, `ck_parada_frecuencia`, `ck_parada_aforo`, `ck_parada_horario`. |
| R19 / M19 — sin paradas activas en vías con cierre total | Trigger en `parada` y trigger al cerrar la vía con paradas activas. |
| R20 / M20 — dominios de tipo, estado y modos de una vía | `ck_via_tipo`, `ck_via_estado`, `ck_via_modo_permitido_modo`. |
| T01–T03 — integridad referencial del territorio | Claves foráneas compuestas con `ON UPDATE CASCADE`. |
| T09 — cada usuario corresponde a exactamente un actor | `ck_usuario_tipo_actor` + una clave foránea por cada tipo. |
| T10 — un actor no tiene dos cuentas | `ak_usuario_comercio`, `ak_usuario_guia`, `ak_usuario_visitante`, `ak_usuario_institucion`. |
| T11 — cada validador es exactamente un comercio o un guía, sin repetirse | `ck_validador_tipo_actor`, `ak_validador_comercio`, `ak_validador_guia`. |
| T19 — la clave (RTN, licencia) de un guía no se repite | `ak_guia_rtn_licencia`. |
| M46 — dominios de grupo sanguíneo, trayectoria, tarifa, aforo y nivel territorial | `ck_visitante_grupo_sanguineo`, `ck_guia_tarifa_hora`, `ck_guia_anios_trayectoria`, `ck_comercio_aforo`, `ck_institucion_nivel_territorial`. |

`usuario.tipo` deja lista la base para M34, M36 y M37, que se implementan con la tabla
`incidencia` en la iteración de monitoreo y comunidad (T06).

M03 se valida recién en el `COMMIT` porque es una regla entre dos tablas: así se puede crear
un hito y sus horarios en la misma transacción. Por eso la API envuelve cada alta y edición
en `withTransaction`.

## Verificación automatizada

`db:check` aplica los tres scripts sobre PGlite (PostgreSQL compilado a WebAssembly) y prueba
que cada restricción acepte lo válido y rechace lo inválido:

```bash
npm run db:check     # 57 comprobaciones sobre el esquema
npm run api:check    # 36 comprobaciones de la API contra Next + PGlite
```

`db:check` cubre el esquema completo, incluidos los actores. Además, los tres scripts se
aplicaron contra PostgreSQL 17.10 instalado (clúster temporal en el puerto 55433) el 25/11:
la base queda con 22 tablas y la semilla completa.

`npm run dev:local` usa el mismo motor con almacenamiento en `./.pglite` para desarrollar sin
instalar PostgreSQL. No reemplaza la entrega: sirve para no bloquear el trabajo del back.

## API

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/api/salud` | Estado de la conexión y conteo de tablas. |
| GET | `/api/catalogos` | Estados, municipios, parroquias y categorías. |
| GET | `/api/hitos` | Listado; acepta `q`, `parroquia`, `estado`, `categoria`. |
| POST | `/api/hitos` | Alta transaccional con categorías y horarios. |
| GET | `/api/hitos/:clave` | Ficha por clave compuesta. |
| PUT | `/api/hitos/:clave` | Actualización completa; puede cambiar la clave (cascada). |
| DELETE | `/api/hitos/:clave` | Baja con borrado en cascada de hijos. |

La clave de un hito se arma con sus cuatro columnas separadas por `~`, codificadas para URL:
`Plaza%20Bol%C3%ADvar~Catedral~Libertador~Distrito%20Capital`. La API devuelve ese valor en el
campo `id` y el front lo usa tal cual.

Errores: `{ "error": { "code", "message", "constraint?", "field?" } }`. Los códigos de
PostgreSQL se traducen a 400 (`23514`, `23502`, `22P02`), 409 (`23505`, `23503`) y 503
(`ECONNREFUSED`, base o `DATABASE_URL` ausentes). El nombre del constraint viaja en la
respuesta, así que un rechazo de la base se puede rastrear hasta la regla del ERE.

## Siguiente iteración

1. Rutas: `ruta`, `fija`, `dinamica`, `dinamica_preferencia_transporte`, `punto_itinerario`,
   `ruta_punto`, `ruta_via`, `ruta_guia`, `recorrido` (T04–T08, M10–M21).
2. Comercial, monitoreo y comunidad: `experiencia`, `experiencia_incluye_hito`, `credencial`,
   `incidencia`, `afectable`, `evaluacion`, `evaluable`, `visita` (T12–T18, R22–R46).
3. Procedimientos, funciones de los reportes R-01 a R-08 y seguridad (roles, cuentas y
   privilegios).
