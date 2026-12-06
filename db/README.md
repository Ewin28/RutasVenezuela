# Base de datos — SQL del proyecto

Este directorio contiene el SQL escrito a mano del proyecto. No hay ORM: las restricciones
del ERE se implementan en la base, tal como las numera el documento
[`Restricciones del ERE y Modelo Relacional`](../docs/RutasVenezuela_Restricciones_ERE_y_Modelo_Relacionalv7.pdf).

## Scripts

Se aplican en este orden:

| Archivo | Contenido |
| --- | --- |
| `01_drop.sql` | Borra los objetos del proyecto en la base seleccionada. Conserva las cuentas y los roles del clúster. |
| `02_schema.sql` | Crea las tablas, claves, `CHECK`, índices y triggers, y aplica las modificaciones de tablas (`ALTER TABLE`) de VA-03 y VA-04. |
| `03_seed.sql` | Datos de prueba en una sola transacción. |
| `04_seguridad.sql` | Crea los roles y cuentas que falten y otorga privilegios a la base. Conserva las contraseñas de cuentas existentes. |

```bash
createdb -U postgres rutasvenezuela
psql -U postgres -d rutasvenezuela -v ON_ERROR_STOP=1 -f db/01_drop.sql
psql -U postgres -d rutasvenezuela -v ON_ERROR_STOP=1 -f db/02_schema.sql
psql -U postgres -d rutasvenezuela -v ON_ERROR_STOP=1 -f db/03_seed.sql
psql -U postgres -d rutasvenezuela -v ON_ERROR_STOP=1 -f db/04_seguridad.sql
```

## Autoría de los scripts

Según el documento de la Primera Entrega: Edwin Li tradujo territorio y patrimonio (T01–T03,
M01–M09) y rutas y movilidad (T04–T08, M10–M21); Axel Apiscope tradujo actores (T09–T11, T19,
M34, M36–M37) y comercial, monitoreo y comunidad (T12–T18, M22–M33, M35, M38–M46). El encabezado
de `02_schema.sql` reproduce el reparto y los comentarios junto a cada restricción indican qué
identificador se implementa. Las correcciones del ERE posteriores a la Primera Entrega están
anotadas en los comentarios de `parada_equipamiento`, `punto_anclaje` y `via`.

## Correcciones del ER para la defensa

- **Visitante** se identifica por `(tipo_documento, nro_documento)`. La columna generada
  `documento_ref` es una clave alternativa derivada del par que conserva la forma de
  las referencias de la aplicación. Por ejemplo, un pasaporte con número `12345`
  se referencia como `P-12345`. Las claves externas existentes de credenciales,
  usuarios y recorridos apuntan a esa clave alternativa.
- **Parada** registra cada equipamiento presente en `parada_equipamiento`. Los formularios
  conservan las casillas de selección y el servidor traduce la selección a filas.
- **Vía** conserva su código interno. **Experiencia** conserva `cupo_max` como límite
  de beneficiarios por credencial.
- **Punto de anclaje** es una entidad fuerte y su clave es el propio `codigo`; el hito queda
  como clave foránea obligatoria. La corrección del ERE cuestionaba que fuera débil teniendo
  código propio, así que se dejó fuerte.

## Alcance de esta iteración

Tablas: `estado`, `municipio`, `parroquia`, `categoria`, `hito`, `hito_categoria`,
`hito_horario`, `evento`, `punto_anclaje`, `via`, `via_modo_permitido`, `parada`,
`parada_cercana_hito`, `parada_equipamiento`, `visitante`, `visitante_accesibilidad`, `guia`,
`guia_especialidad`, `guia_idioma`, `comercio`, `institucion`, `validador` y `usuario`.
Los nombres de tablas, columnas y claves siguen el modelo relacional (T01–T03, T09–T11,
T19, M01–M21 y M46).

### Clave de `via`

`via.codigo` es un identificador interno del tramo. El enunciado define un código oficial solo
para las paradas de transporte ("código oficial de terminal"), no para las vías, así que este
código no se presenta como oficial. Es la clave que referencian `parada`, `incidencia`,
`ruta_via` y `via_modo_permitido`; reemplazarla por una clave natural obligaría a migrar esas
cuatro relaciones. La corrección del ERE sobre este punto está anotada para consultar con la
profesora.

### Equipamiento de `parada`

El equipamiento de una parada es un atributo multivaluado con dominio cerrado, no un conjunto de
columnas booleanas: `parada_equipamiento (codigo_oficial, equipamiento)` con los seis valores del
enunciado (`techo`, `iluminacion`, `taquilla`, `vigilancia`, `estacionamiento`, `bicicletas`).
La corrección del ERE pedía exactamente eso.

### Clave de `punto_anclaje`

El punto de anclaje es una entidad fuerte: su clave es `codigo` y el hito queda como referencia
obligatoria por clave foránea. La corrección del ERE cuestionaba que fuera débil teniendo código
propio, así que se dejó fuerte.

### Itinerario sin repetidos (T08)

`ruta_punto` tiene claves alternas `t08_ruta_punto_hito` y `t08_ruta_punto_parada`: un mismo
hito o una misma parada no puede aparecer dos veces en el itinerario de una ruta. El formulario
de "Crear mi ruta" y la API lo rechazan antes de guardar.

### Participaciones (1,n) T01–T03

T01 (todo estado tiene al menos un municipio), T02 (todo municipio tiene al menos una parroquia)
y T03 (todo hito tiene al menos una categoría) están automatizados con triggers de restricción
diferidos que se comprueban al confirmar la transacción. Por eso el alta de un estado exige
`primerMunicipio`, la de un municipio exige `primerParroquia` y la de un hito exige al menos una
categoría: el padre y su primer hijo se insertan juntos en la misma transacción. `db:check`
verifica los tres rechazos y que los datos de prueba sí cumplen las participaciones. Los triggers
no se disparan al borrar, para permitir la secuencia parroquia → municipio → estado: cada
borrado en orden deja la base consistente al confirmar la transacción.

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

## Rutas e itinerarios (Axel)

La clave de `ruta` es `(nombre_ruta, municipio_ruta, estado_ruta)`. Las categorías,
vías y guías enlazan los catálogos de la base mediante `ruta_categoria`, `ruta_via`
y `ruta_guia`. Una ruta requiere al menos una categoría.

- T04 y M10: al menos dos posiciones, numeradas desde 1 sin saltos. La clave de
  `ruta_punto` es la clave de la ruta más `orden`.
- T06: `ruta.tipo` representa la especialización total y disjunta. Las rutas
  dinámicas tienen creador y preferencias de transporte en
  `dinamica_preferencia_transporte`. El creador usa la clave actual de `visitante`.
- T07 y T08: cada posición referencia exactamente un hito o una parada. Las referencias
  reutilizan las claves de esos catálogos y se guardan directamente en la posición
  del itinerario. Un lugar puede aparecer en distintas rutas o repetirse en posiciones
  intermedias. M11 compara los lugares de los extremos y exige que sean distintos.
- T05 y M14: la ruta tiene al menos una vía e incluye la vía de cada parada del itinerario.
- M12, M13, M15 y M21: duración positiva, dificultad válida, ningún hito cerrado
  permanentemente y al menos un modo compatible por vía en rutas dinámicas.

`validar_ruta` comprueba las reglas cruzadas con triggers diferidos. Cambios en
hitos, paradas y modos de las vías también revalidan las rutas afectadas. Los cambios
que pueden invalidar itinerarios se serializan con un bloqueo transaccional.
El procedimiento `reemplazar_itinerario` guarda las posiciones a partir del orden
recibido. La API invoca ese procedimiento en la misma transacción que el resto de la ruta.

Si ya existe una base local con una versión anterior, crea una base de desarrollo nueva
antes de aplicar los scripts. Para PGlite, detén la aplicación y renombra `.pglite`
para conservar la copia anterior. `npm run dev:local` inicializa la base nueva.

## Experiencias y credenciales (Axel)

- Una experiencia toma su ruta, comercio y guía de los catálogos existentes. La clave
  alterna es `(titulo, fecha_activacion)` (T18). El guía acompaña la ruta (M26) y
  los hitos incluidos pertenecen a su itinerario (T14, M27). Si cambia el itinerario,
  el trigger comprueba que las experiencias sigan teniendo sus hitos.
- La vigencia incluye ambas fechas y el vencimiento es posterior a la activación.
  Dos experiencias pueden reutilizar un código promocional en períodos disjuntos
  (M22, M25). El cupo es por grupo y el mínimo es una persona (M23). El precio
  y el descuento se validan en la base (M24).
- La credencial reserva un hito para un visitante. Si se vincula a una experiencia,
  el hito debe formar parte de ella y el grupo y la fecha deben caber en sus
  condiciones. Se usa la clave de Visitante vigente en el repositorio.
- `canjear_credencial` guarda el validador y la hora del servidor en Caracas, en
  una sola operación. Una credencial finalizada conserva su estado. Se valida
  el día y el horario del hito al canjear (M28–M32). Una credencial emitida se
  muestra como vencida si pasó el día de visita. Solo se borran las canceladas.
- Las pantallas de Comercial consumen la API. La selección del validador registra
  el actor del canje. La autenticación y los permisos por rol corresponden a T09.
- VA-03: el trigger protege el identificador de emisión. La app firma el código y su
  identificador con HMAC-SHA-256. La función `registrar_verificacion_credencial` inserta la
  huella, la fecha y el resultado en `intento_verificacion_credencial`. La semilla incluye un intento
  de prueba. Para la demostración, emití un pase nuevo y pegalo en Comercial → Verificar credencial.

La semilla deja `CR-DEMO-01` emitida para hoy, en la Plaza Bolívar de libre acceso.
Sirve para probar el canje desde la ficha con cualquiera de los validadores registrados.


## Incidencias, actividad y evaluaciones (Axel)

- Incidencias (M33–M41): un reporte afecta directamente a un hito o una vía.
  Los visitantes y guías lo dejan preliminar hasta que una institución confirma
  su severidad. Los reportes institucionales comienzan activos. El procedimiento
  `gestionar_incidencia` registra confirmación, prórroga justificada y cierre.
  Si hubo confirmación, la misma institución cierra el reporte. El reloj del
  gestor se toma en Caracas. Un reporte confirmado cuyo plazo pasó se muestra
  fuera de plazo y queda fuera de las incidencias activas hasta prorrogarse o cerrarse.
- Las visitas y los recorridos conservan el instante de registro. El procedimiento
  `completar_recorrido` registra la hora en que el recorrido terminó.
- Evaluaciones (M42–M45): se califica un hito o una ruta. PostgreSQL exige
  actividad previa del mismo visitante y protege la evidencia mientras respalde
  una evaluación. Un hito admite una visita directa o un recorrido completado
  cuyo itinerario lo incluya. El promedio de cada hito se calcula al consultar
  (R06), a partir de las evaluaciones guardadas.
- La interfaz usa catálogos para escoger al reportante, la institución y el
  visitante. Autenticar a esos actores y limitar quién puede registrar actividad,
  editar o borrar es parte de la tarea de seguridad.

### VA-04 · Verificación guiada e historial

- `iniciar_recorrido_guiado` copia a `recorrido_hito` los hitos, su orden y la duración
  estimada de la ruta como mínimo. Las paradas de transporte no requieren marca.
- `marcar_hito_recorrido` registra cada hito en orden con la fecha del servidor
  y el usuario de guía o institución elegido por el operador.
- `cerrar_recorrido_guiado` exige todos los hitos y el mínimo transcurrido. La API
  verifica la firma y registra el intento en la bitácora de VA-03. PostgreSQL
  comprueba titular, hito, fecha, vigencia y experiencia vinculada. Cada emisión
  puede verificar un recorrido. El cierre habilita la evaluación con la evidencia
  guardada, incluso si el itinerario se edita después.
- El historial pide un pase firmado del titular y muestra sus hitos, visitas,
  recorridos y evaluaciones. También acepta pases vencidos o canjeados.


## Procedimientos y funciones de negocio (T07)

- R06: `hito.calificacion_promedio` guarda el promedio de las evaluaciones del hito. El
  trigger `trg_evaluacion_actualiza_promedio` lo recalcula al insertar, editar o borrar una
  evaluación, y `calcular_calificacion_promedio(...)` resuelve la consulta puntual.
- R03–R05: `reemplazar_horarios_hito(...)` reemplaza el conjunto de horarios de un hito en
  una sola operación. Los triggers existentes validan libre acceso, rango y día único, y la
  API lo usa al crear y editar hitos.

## Reportes (T08)

Cuatro funciones de solo lectura resuelven los reportes del módulo de Edwin:

| Reporte | Función | Salida |
| --- | --- | --- |
| R-01 Afluencia por ruta | `reporte_afluencia_ruta(desde, hasta)` | recorridos, visitantes distintos, completados, hora pico, promedio diario y variación contra el período anterior |
| R-02 Incidencias por zona | `reporte_incidencias_zona(estado, municipio)` | incidencias activas por zona y severidad, elementos afectados y promedio de resolución en horas |
| R-03 Conservación de hitos | `reporte_conservacion_hitos(estado, parroquia)` | estado operativo, promedio de evaluaciones, visitas, incidencias activas y clasificación de conservación |
| R-04 Guías certificados | `reporte_guias_certificados(zona, idioma, especialidad)` | datos del guía, idiomas, especialidades y rutas asignadas |

R-01 compara contra el período anterior de igual duración y devuelve `NULL` en la variación
cuando ese período no tiene recorridos. R-02 usa la parroquia como zona de un hito y la propia
vía como zona de una incidencia vial, porque una vía no tiene parroquia en el modelo. R-03
clasifica cada hito como `Fuera de servicio`, `Crítico`, `En restauración`, `Clausurado`,
`En observación` u `Óptimo`. R-04 concatena idiomas y especialidades para mostrarlos en una
sola fila. La API (`/api/reportes/:reporte`) y las pantallas `/reportes/r-01` a
`/reportes/r-04` consumen estas funciones; el observatorio VA-06 agrega las mismas tablas por
día y por zona desde `/api/observatorio`.

## Seguridad: roles, cuentas y privilegios (T09)

`04_seguridad.sql` implementa la seguridad del gestor sobre el esquema ya cargado.
Los roles de grupo agrupan permisos por módulo y las cuentas de acceso los heredan:

| Rol de grupo | Privilegios sobre objetos |
| --- | --- |
| `rv_lectura` | Lectura de tablas operativas con permisos por columna en `usuario` y `comercio`. |
| `rv_territorio` | `INSERT`, `UPDATE`, `DELETE` en `estado`, `municipio` y `parroquia`. |
| `rv_patrimonio` | DML en `categoria`, `hito`, `hito_categoria`, `hito_horario`, `evento` y `punto_anclaje`. |
| `rv_movilidad` | DML en `via`, `via_modo_permitido`, `parada`, `parada_cercana_hito` y `parada_equipamiento`. |
| `rv_actores` | DML en las nueve relaciones de actores, de `visitante` a `usuario`, y lectura de la cuenta bancaria de `comercio`. |
| `rv_rutas` | DML en `ruta`, `ruta_categoria`, `ruta_guia`, `ruta_via`, `dinamica_preferencia_transporte` y `ruta_punto`. |
| `rv_comercial` | DML en `experiencia`, `experiencia_incluye_hito` y `credencial`. Ejecuta `registrar_verificacion_credencial`. |
| `rv_monitoreo` | DML en `incidencia`, `recorrido` y `visita`. |
| `rv_comunidad` | DML en `evaluacion`. |
| `rv_reporte` | Hereda `rv_lectura` y ejecuta las funciones `reporte_*`. |
| `rv_operador` | Los ocho módulos y `rv_reporte`. |
| `rv_administrador` | `rv_operador` y `TRUNCATE` en todas las tablas y lectura de `intento_verificacion_credencial`. |

| Cuenta | Hereda | Uso |
| --- | --- | --- |
| `rv_app` | `rv_operador` → `rv_reporte` → `rv_lectura` | Aplicación web: lectura general y escritura de los ocho módulos. Además, `SELECT` sobre `usuario.contrasena` para autenticar el inicio de sesión; ese permiso es solo de la cuenta y no llega a `rv_lectura`, a los reportes ni a `rv_analista`. |
| `rv_analista` | `rv_reporte` | Solo lectura y reportes. |
| `rv_admin` | `rv_administrador` | Mantenimiento, incluido `TRUNCATE`. |

Privilegios del sistema: `CONNECT` solo para las tres cuentas —se revoca de `PUBLIC`— y
`USAGE` sobre `public` sin `CREATE`. Ninguna cuenta es superusuario ni puede crear bases,
roles u objetos. Sobre los objetos, cada módulo escribe solo sus tablas; `rv_reporte` ejecuta
las ocho funciones de reporte, cada procedimiento de negocio se otorga al módulo que lo
invoca y `EXECUTE` se revoca de `PUBLIC`. Los procedimientos de negocio son `SECURITY DEFINER`
con `search_path = public, pg_temp`, así el cuerpo se ejecuta con los privilegios del dueño y
no depende de los permisos del llamador.

Las contraseñas son de demostración y se cambian en un despliegue real. La conexión de la
aplicación queda:

```env
DATABASE_URL=postgresql://rv_app:rv_app_demo@localhost:5432/rutasvenezuela
```

Ajustá el puerto al de tu instalación. `04_seguridad.sql` se puede aplicar más de una vez, y
`01_drop.sql` borra las cuentas al final para que la secuencia completa sea repetible.

## Verificación automatizada

`db:check` aplica los cuatro scripts sobre PGlite (PostgreSQL compilado a WebAssembly) y prueba
que cada restricción acepte lo válido y rechace lo inválido, incluidos los privilegios:

```bash
npm run db:check     # 151 comprobaciones sobre el esquema y la seguridad
npm run api:check    # 200 comprobaciones de la API contra Next + PGlite
```

`db:check` cubre el esquema completo, las reglas de rutas e itinerarios y la seguridad:
comprueba las cuentas, las contraseñas SCRAM, `CONNECT`/`USAGE`, que `rv_app` escribe y no
puede truncar ni crear tablas, que `rv_analista` solo lee y ejecuta reportes, y que
`04_seguridad.sql` se aplica dos veces. Las pruebas de permisos usan `SET ROLE` y revierten
la transacción. Además, los cuatro scripts se aplicaron contra PostgreSQL 17.10 instalado en
un clúster temporal del puerto 55433: el 25/11 la versión de 22 tablas, el 29/11 la de 35
tablas y el 01/12 la versión completa con seguridad. La versión completa se aplicó dos veces
seguidas sin errores.

`api:check` se conecta como `postgres` porque PGlite es de un solo usuario; los privilegios se
verifican en `db:check` con `SET ROLE`. En PostgreSQL instalado la aplicación usa `rv_app`.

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
| GET | `/api/rutas/catalogos` | Municipios, categorías, puntos de itinerario, vías, guías y creadores. |
| GET / POST | `/api/rutas` | Listado y alta transaccional de rutas. |
| GET / PUT / DELETE | `/api/rutas/:clave` | Consulta, edición (incluye reordenamiento) y baja. |
| GET | `/api/comercial/catalogos` | Rutas, hitos, guías, comercios, visitantes y validadores. |
| GET / POST | `/api/experiencias` y `/api/credenciales` | Listado y alta. |
| GET / PUT / DELETE | `/api/experiencias/:id` y `/api/credenciales/:codigo` | Consulta, edición y baja. |
| PATCH | `/api/credenciales/:codigo` | Canje con validador o cancelación. |
| GET | `/api/seguimiento/catalogos` | Reportantes, instituciones, visitantes, hitos, vías y rutas. |
| GET / POST | `/api/incidencias` y `/api/evaluaciones` | Listado y alta. |
| GET / PUT / DELETE | `/api/incidencias/:id` y `/api/evaluaciones/:id` | Consulta, edición y baja. |
| PATCH | `/api/incidencias/:id` | Confirmación, prórroga o cierre institucional. |
| GET / POST / PATCH / DELETE | `/api/actividad` | Listar, registrar, completar un recorrido o borrar actividad. |

En Rutas, el campo `id` es la clave compuesta serializada como arreglo JSON.
El cliente usa `encodeURIComponent(id)` al colocarlo en la URL.

La clave de un hito se arma con sus cuatro columnas separadas por `~`, codificadas para URL:
`Plaza%20Bol%C3%ADvar~Catedral~Libertador~Distrito%20Capital`. La API devuelve ese valor en el
campo `id` y el front lo usa tal cual.

Errores: `{ "error": { "code", "message", "constraint?", "field?" } }`. Los códigos de
PostgreSQL se traducen a 400 (`23514`, `23502`, `22P02`), 409 (`23505`, `23503`) y 503
(`ECONNREFUSED`, base o `DATABASE_URL` ausentes). El nombre del constraint viaja en la
respuesta, así que un rechazo de la base se puede rastrear hasta la regla del ERE.

## Reportes R-05 a R-08 (Axel)

| Reporte | Función de lectura | Criterio |
| --- | --- | --- |
| R-05 | `reporte_experiencias_vigentes` | Solapamiento inclusivo de los períodos y comercio opcional. El cupo corresponde a cada grupo. |
| R-06 | `reporte_evaluaciones_seguridad` | Evaluaciones verificadas del período, agrupadas por clave de ruta o hito, con promedios y comentarios. |
| R-07 | `reporte_paradas_operativas` | Estado y modalidad opcionales, con coordenadas y estado de su vía. |
| R-08 | `reporte_comercios_aliados` | Comercios por categoría con sus experiencias vigentes en la fecha seleccionada, incluidos comercios sin promociones. |

Cada función la consume `/api/reportes/r-05` a `/api/reportes/r-08` y tiene permiso
de ejecución para el rol de reportes. El catálogo de filtros comerciales está en
`/api/reportes/catalogos-comerciales`.

## Siguiente iteración
