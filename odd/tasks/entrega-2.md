# Entrega 2 — Sistema completo al 7 de diciembre

Objetivo: llegar al 7/12 con la aplicación web, los scripts completos de la base, los
reportes y la seguridad, sobre PostgreSQL 17 y Next.js 16. Rama `main`. Entrega por commits
de unidad de trabajo, con el autor real de cada módulo. Runner: `npm run db:check`,
`npm run api:check`, `npm run typecheck` y `npm run build`.

## Specs

S1 — La Aplicación Web: "El código fuente completo de la implementación del proyecto (CRUD,
interfaces, algoritmos, etc.) según la lista de requisitos y el plan."

S2 — "Archivo README: Un documento que indique de forma clara y detallada el paso a paso
necesario para desplegar y ejecutar la aplicación."

S3 — "Scripts de la Base de Datos Completos": creación, eliminación, inserción y modificación
de tablas; reglas de integridad con mecanismos nativos; "la implementación en PL/SQL de
restricciones, triggers, procedimientos almacenados y funciones"; "un script con datos de
prueba registrados en cada una de las entidades"; "los archivos fuente o ejecutables de todos
los reportes del sistema, incluyendo tanto los archivos ejecutables o plantillas generadas
mediante motores de informes (como JasperReports o jsreport) o los reportes nativos integrados
en la aplicación web"; y "la implementación en el sistema gestor de la seguridad que aplique al
negocio (roles, cuentas de usuario, privilegios de sistema y privilegios sobre objetos)".

S4 — "Cada integrante del equipo deberá desarrollar sus funcionalidades a través de todas las
capas de la aplicación (frontend, backend y acceso a datos), respetando el plan de proyecto.
Asimismo, cada miembro será responsable de implementar la porción de la base de datos
vinculada a su módulo, lo cual deberá incluir el desarrollo de triggers, procedimientos
almacenados (stored procedures) y funciones."

S5 — "La aplicación debe ser obligatoriamente Web."

S6 — "Las tablas que se muestren en la aplicación deben contener obligatoriamente paginado,
búsqueda y ordenamiento por columnas."

S7 — "Especificar claramente el ambiente de desarrollo único y el Sistema Gestor de Base de
Datos Relacional utilizado."

S8 — "el repositorio conserve el historial íntegro y progresivo de commits de cada integrante.
No se evaluarán entregas cuyo repositorio carezca de historial de versiones o refleje el
trabajo concentrado en un solo día."

S9 — "Formato de envío": correo con el asunto exacto "Segunda entrega proyecto grupo X NRC Y"
y el enlace al repositorio dentro del plazo.

S10 — Pedido del usuario: "quiero que tengamos algo que sea como una parte de iniciar sesion que
inicie como el empleador, y luego una session para el visitante". Alcance: pantalla `/ingresar`
con dos accesos (empleado y visitante); credenciales verificadas contra la tabla `usuario` con
el mismo hash scrypt que ya usa la API; cookie de sesión firmada, HttpOnly y SameSite=Lax; el
modo empleado abre el backoffice y el modo visitante abre `/explorar`; el catálogo y las fichas
públicas dejan de ser anónimos. Las cuentas de ejemplo de `db/03_seed.sql` usan la contraseña
`demo1234`. Criterio: un empleado no puede entrar por la pestaña de visitante ni al revés, una
contraseña incorrecta no crea sesión, una cookie manipulada o vencida se rechaza, y cerrar
sesión vuelve a `/ingresar`. La API HTTP sigue abierta para las pruebas automatizadas y la
seguridad de base (roles y privilegios) no cambia.

## Tasks

| ID | Tarea | Specs | Responsable | Fecha | Estado |
| --- | --- | --- | --- | --- | --- |
| T01 | Probar los scripts contra PostgreSQL 17 real y actualizar el README | S2, S7 | Edwin | 24/11 | hecho — PostgreSQL 17.10 en clúster temporal y README actualizado |
| T02 | Movilidad y punto de anclaje: 5 relaciones, R09 y R16–R20 | S3, S4 | Edwin | 24/11 | hecho — `db:check` 36/36 |
| T03 | Actores: 9 relaciones, T09–T11, T19, M46 | S3, S4 | Edwin | 25/11 | hecho — `db:check` 57/57 |
| T04 | Rutas e itinerarios: T04–T08, M10–M15 y M21 | S3, S4 | Axel | 26/11 | hecho: esquema, API y pantalla; Recorrido pasa a T06 |
| T05 | Comercial: experiencias y credenciales, R22–R32 | S3, S4 | Axel | 27/11 | hecho: esquema, API y pantallas |
| T06 | Monitoreo y comunidad: incidencias, evaluaciones, recorridos y visitas, R33–R45 | S3, S4 | Axel | 27–28/11 | hecho: esquema, API y pantallas |
| T07 | Procedimientos y funciones de negocio | S3, S4 | Edwin, Axel | 29/11 | hecho — Axel: `reemplazar_itinerario`, `canjear_credencial`, `gestionar_incidencia`, `completar_recorrido`; Edwin: R06 con atributo y trigger, `reemplazar_horarios_hito`; `db:check` 105/105 |
| T08 | Funciones de los reportes R-01 a R-08 | S3 | Edwin, Axel | 02/12 | hecho — Edwin: R-01 a R-04; Axel: R-05 a R-08; db:check 140/140 |
| T09 | Seguridad: roles, cuentas y privilegios; seed completo | S3 | Edwin, Axel | 01/12 | hecho - `db/04_seguridad.sql`; `db:check` 134/134 |
| T10 | API y pantallas por módulo, con paginado, búsqueda y orden | S1, S6 | Edwin, Axel | 01–05/12 | hecho — Territorio, Movilidad, Actores y Patrimonio con API y pantalla; `api:check` 135/135 |
| T11 | Reportes en la app y funcionalidades VA-01, VA-03, VA-04 y VA-06 | S1 | Edwin, Axel | 02–04/12 | hecho — R-01 a R-08 y VA-01, VA-03, VA-04 y VA-06 implementados; API 190/190 en PostgreSQL 17.12 |
| T12 | README final, verificación y correo de entrega | S2, S9 | Edwin | 06/12 | README y reinstalación verificados. Quedan confirmar acceso de Marlene, completar grupo y NRC en el asunto y enviar antes del 7/12. |
| T13 | Rediseño visual para la presentación del proyecto | S1, S6 | Edwin | 03/12 | hecho — commit `7c49d99`; tokens, shell, tarjetas, tablas y gráficos; `db:check` 134/134, `api:check` 161/161, `typecheck` y `build` limpios |
| T14 | Portal de visitante: catálogo público y fichas de ruta e hito | S1, S6 | Edwin | 03/12 | hecho — commit `1a7a423`; modo visitante de solo lectura sobre la misma API, búsqueda y filtros, itinerario, horarios y enlaces a Maps; `db:check` 134/134, `api:check` 161/161, `typecheck` y `build` limpios |
| T15 | Inicio de sesión: sesión de empleado y sesión de visitante | S1, S10 | Edwin | 03/12 | hecho — commit `8dfaac2`; `/ingresar` con dos accesos, cookie firmada HMAC de 8 h, guardas por rol en el proxy y seed con hashes scrypt; `db:check` 134/134, `api:check` 171/171, `typecheck` y `build` limpios |
| T16 | Integrar el trabajo de Axel y habilitar la lectura del hash para el login | S3, S10 | Edwin | 04/12 | hecho — merge `f5c90af` y commit `b4b14a8`; `GRANT SELECT (contrasena) ON usuario TO rv_app`; `db:check` 151/151, `api:check` 200/200, `typecheck` y `build` limpios |

## Cierre de la segunda entrega (2–7 de diciembre)

La planificación original de la Entrega 1, secciones 4.2 y 4.3, llegaba hasta enero.
Para estos últimos días aplica el plazo del 7/12 comunicado por la profesora y el
corte interno que acordó Axel para el sábado 5/12. El domingo queda para estudio y
simulacro de defensa.

| Día | Trabajo para cerrar | Evidencia |
| --- | --- | --- |
| Miércoles 2/12 | Axel: completar R-05 a R-08 y VA-03, incluidos SQL, API y pantallas. | Reportes con datos de la semilla y pruebas de firma, estados y auditoría. |
| Jueves 3/12 | Axel: iniciar VA-04. Edwin y Axel: revisar el acceso de los operadores a los módulos. | Reglas del recorrido y revisión de permisos. |
| Viernes 4/12 | Axel: VA-04, verificación de recorrido e historial. Edwin y Axel: cruzar las reglas y el modelo corregido con la app. | Recorrido con hitos y credencial de prueba; informe de discrepancias del modelo. |
| Sábado 5/12 | Integrar en `main`, instalar desde cero en PostgreSQL 17 y comprobar la semilla, los permisos, los reportes y el README. Verificar acceso de la profesora al repositorio y preparar el correo con grupo y NRC reales. | Revisión completa en la computadora de la defensa y versión lista para entregar. |
| Domingo 6/12 | Estudiar y hacer el simulacro con todo el equipo. | Un caso de cada módulo y explicación de sus reglas y decisiones. |
| Lunes 7/12 | Enviar o confirmar el envío en el plazo de la profesora y estar disponibles para la defensa. | Correo con el enlace accesible y el asunto solicitado. |

## Log

L1 — Pedido del usuario: "esto es lo que me mando la profe. quiero hacerlo en varias partes
porque dice que no puedo hacer un commit de 1 solo dia entonces, hacer eso dentro de estos
dias hasta el 7 de diciembre, dime que falta por hacer y que haremos mañana".

L2 — Reparto confirmado: "desde sus cuentas". Axel y Ricardo commitean desde sus propias
cuentas; el repositorio no puede quedar con un solo autor.

L3 — Alcance confirmado: "los que faltan no pasa nada solo haremos las mia y las de axel".
Ricardo no participa; VA-02 y VA-05 quedan fuera de la ruta crítica. Quedan VA-01 y VA-06
(Edwin) y VA-03 y VA-04 (Axel).

L4 — Criterio de autoría de la base: se usa la sección 4.3 del PDF de la Entrega 1 (CRUD por
módulo) y no la sección 2.1 (autoría de la traducción relacional), porque la profesora pide
"la porción de la base de datos vinculada a su módulo". Edwin: territorio, patrimonio,
movilidad y actores. Axel: rutas, comercial, monitoreo y comunidad.

L5 — 24/11: agregadas `punto_anclaje`, `via`, `via_modo_permitido`, `parada` y
`parada_cercana_hito` con R09 y R16–R20; `db:check` pasa 36/36. R20 escribe "caminera" y
M20 "caminería": se usa la forma del catálogo del ERE.

L6 — 25/11: agregadas las 9 relaciones de actores (`visitante`, `visitante_accesibilidad`,
`guia`, `guia_especialidad`, `guia_idioma`, `comercio`, `institucion`, `validador` y
`usuario`) con T09–T11, T19 y M46; `db:check` pasa 57/57. Los tres scripts se aplicaron
también contra PostgreSQL 17.10 instalado en un clúster temporal: 22 tablas y la semilla
completa. M34, M36 y M37 dependen de `incidencia`, así que se implementan en T06. T01 queda
cerrada con esa prueba y el README actualizado.

L7 — 29/11: revisión de las ramas de Axel (`axel/rutas-itinerarios`,
`axel/experiencias-credenciales`, `axel/incidencias-evaluaciones`), apiladas sobre
`6743654`. Verificación: `db:check` 98/98, `api:check` 71/71, `typecheck` y `build`
limpios; los tres scripts se aplicaron dos veces seguidas contra PostgreSQL 17.10 real
(clúster temporal en 55433) con 35 tablas y la semilla completa. Integración con
`git merge --ff-only` de la punta `02969e7`, que conserva los 8 commits de Axel con su
autoría. README raíz y `db/README.md` actualizados con las reglas de rutas, comercial,
monitoreo y comunidad y con la prueba en motor real. R06 queda para T07: el modelo pide el
atributo `hito.calificacion_promedio` y hoy solo se calcula al consultar.

L8 — 29/11: T07 de Edwin. R06 pasa a ser un atributo real: `hito.calificacion_promedio`
con `CHECK` de rango y el trigger `trg_evaluacion_actualiza_promedio` sobre `evaluacion`,
que lo recalcula al insertar, editar o borrar; `calcular_calificacion_promedio(...)` queda
como función de consulta. Se agrega el procedimiento `reemplazar_horarios_hito(...)` para
reemplazar los horarios en una sola operación, y la API de hitos lo usa al crear y editar.
Verificación: `db:check` 105/105, `api:check` 71/71, `typecheck` y `build` limpios; en
PostgreSQL 17.10 real el promedio pasa de 4.00 a 3.00 al insertar una evaluación y vuelve a
4.00 al borrarla, y el procedimiento deja un solo horario. Los tres scripts se aplicaron dos
veces seguidas sin errores.

L9 — 29/11: T08 de Edwin, reportes R-01 a R-04 como funciones de solo lectura en el esquema.
R-01 `reporte_afluencia_ruta(desde, hasta)` cuenta recorridos y visitantes distintos, calcula
la hora pico y compara contra el período anterior de igual duración. R-02
`reporte_incidencias_zona(estado, municipio)` agrupa las incidencias activas por zona y
severidad, con los elementos afectados y el promedio de resolución en horas. R-03
`reporte_conservacion_hitos(estado, parroquia)` cruza estado operativo, visitas, evaluaciones
e incidencias y clasifica cada hito. R-04 `reporte_guias_certificados(zona, idioma,
especialidad)` lista los guías con idiomas, especialidades y rutas asignadas. Se agregaron 13
comprobaciones y `db:check` pasa 118/118. R-05 a R-08 quedan para Axel.

L10 — 01/12: T09 de seguridad. `04_seguridad.sql` crea doce roles de grupo —ocho de módulo
con DML solo en sus tablas y cuatro de lectura, reportes, operación y administración— y tres
cuentas sin privilegios de superusuario: `rv_app` (aplicación), `rv_analista` (solo lectura y
reportes) y `rv_admin` (mantenimiento). Privilegios del sistema: `CONNECT` revocado de `PUBLIC`
y `USAGE` sobre `public` sin `CREATE`. Privilegios sobre objetos: `SELECT` general, DML por
módulo, `TRUNCATE` solo para administración, `EXECUTE` de los reportes para `rv_reporte` y de
cada procedimiento para su módulo, con `EXECUTE` revocado de `PUBLIC`. Los procedimientos de
negocio pasan a `SECURITY DEFINER` con `search_path = public, pg_temp`. `01_drop.sql` borra las
cuentas para repetir la secuencia completa. Verificación: 16 comprobaciones nuevas con `SET ROLE`
y `db:check` 134/134, `api:check` 71/71, `typecheck` y `build` limpios; los cuatro scripts se
aplicaron dos veces en PostgreSQL 17.10 real y las cuentas se probaron por `psql`: `rv_app` lee,
reporta y ejecuta el canje pero no puede truncar ni crear tablas; `rv_analista` solo lee y
reporta; `rv_admin` trunca.

L11 — 01/12: T10 de Edwin, módulo de territorio. Se agregaron `src/server/territorio.ts`,
`GET /api/territorio`, `POST /api/territorio/:nivel` y `PUT`/`DELETE
/api/territorio/:nivel/:clave` para estado, municipio y parroquia, con clave compuesta
codificada igual que la de hito. La pantalla `/territorio` usa tres tablas con paginado,
búsqueda y orden por columnas; el borrado se deshabilita cuando hay hijos y la API responde
400 con un mensaje explicado si PostgreSQL rechaza por `ON DELETE RESTRICT` (SQLSTATE 23001,
además de 23503 para `NO ACTION`). Renombrar un estado o mover un municipio arrastra
municipios, parroquias e hitos por `ON UPDATE CASCADE`. Verificación: `api:check` pasó de
71 a 86 comprobaciones (15 nuevas: listados con conteos, altas, duplicados, FK inexistente,
renombre con cascada, movimiento de municipio, borrado protegido, borrado en orden y nivel
inválido); `db:check` 134/134, `typecheck` y `build` limpios. Se actualizaron el README raíz,
`db/README.md`, la navegación y el listado de pendientes.

L12 — 01/12: T10 de Edwin, módulo de movilidad. Se agregaron `src/server/movilidad.ts`,
`src/lib/movilidad-constantes.ts` (dominios de R16, R17 y R20 fuera del acceso a datos para
poder importarlos desde el cliente) y las rutas `GET /api/movilidad`, `GET`/`PUT`/`DELETE
/api/movilidad/:recurso/:codigo` y `POST /api/movilidad/:recurso` para vías y paradas. Las
vías se guardan con sus modos permitidos y las paradas con servicios, tarifa, frecuencia,
aforo, horario, accesibilidad, vía e hitos cercanos; ambos hijos se reemplazan en la misma
transacción que la fila principal. La pantalla `/movilidad` tiene una tabla por entidad con
paginado, búsqueda y orden por columnas, y el borrado de una vía se bloquea si tiene paradas.
La validación cubre R18 (tarifa, frecuencia, aforo y horario), R01 (coordenadas) y R19: una
parada activa sobre una vía con cierre total por mantenimiento devuelve 400 con el
constraint `ck_parada_via_cerrada`. Verificación: `api:check` pasó de 86 a 98
comprobaciones (12 nuevas: listado con conteos y modos, catálogo de hitos, alta de vía y
parada, duplicado, R19, edición con cambio de clave y conservación de hitos, 404 de la clave
anterior, borrados protegidos y en orden, y recurso inválido); `db:check` 134/134,
`typecheck` y `build` limpios.

L13 — 01/12: T10 de Edwin, módulo de actores. Se agregaron `src/server/actores.ts`,
`src/lib/actores-constantes.ts` (dominios de M46, T09 y T11 fuera del acceso a datos),
`src/lib/useActores.ts` y las rutas `GET /api/actores`, `GET`/`PUT`/`DELETE
/api/actores/:recurso/:clave` y `POST /api/actores/:recurso` para visitantes, guías,
comercios, instituciones, validadores y usuarios. El listado devuelve los seis conjuntos y
los catálogos de referencia que alimentan los selects; las listas hijas
(`visitante_accesibilidad`, `guia_especialidad`, `guia_idioma`) se reemplazan en la misma
transacción que la fila principal. La contraseña de usuario se guarda con
`node:crypto.scryptSync` en el formato `scrypt$<salt>$<hash>`, nunca se devuelve y, al editar,
queda intacta si el campo va vacío; el tipo decide cuál de las cuatro referencias se envía
(T09) y el validador exige exactamente una según su tipo (T11). Las seis pantallas
`/actores/*` comparten `CrudEntidad`, que arma formulario y tabla con paginado, búsqueda y
orden por columnas. Los borrados protegidos capturan 23001 y 23503 y devuelven un mensaje por
entidad. Verificación: `api:check` pasó de 98 a 122 comprobaciones (24 nuevas: listados con
conteos, catálogos, contraseña no expuesta, altas y duplicados de las seis entidades, reglas
de aforo, tarifa, nivel territorial, tipo de validador y contraseña corta, edición con
reemplazo de listas hijas y conservación de contraseña, borrados protegidos y en orden, y
recurso inválido); `db:check` 134/134, `typecheck` y `build` limpios.

L14 — 01/12: T10 de Edwin, módulo de patrimonio. Se agregaron `src/server/patrimonio.ts`,
`src/lib/patrimonio-constantes.ts`, `src/lib/usePatrimonio.ts`, las rutas `GET
/api/patrimonio`, `GET`/`PUT`/`DELETE /api/patrimonio/:recurso/:clave` y `POST
/api/patrimonio/:recurso` para eventos y puntos de anclaje, y las pantallas
`/patrimonio/eventos` y `/patrimonio/puntos-anclaje`. La clave compuesta de cinco partes
(nombre o código + las cuatro del hito) se codifica como la de hito y se puede cambiar al
editar. La validación cubre M07 (fecha de fin no anterior al inicio), M08 (un hito cerrado
permanentemente rechaza eventos con `ck_evento_hito_abierto`) y R09 (escala y radio mayores
que cero, azimut y rotación de 0 a menos de 360, inclinación entre -90 y 90), además de R01
para coordenadas. Verificación: `api:check` pasó de 122 a 135 comprobaciones (13 nuevas:
listado con conteos y claves de cinco partes, alta de evento, M07, M08, edición con cambio de
clave y 404 de la anterior, baja, alta de punto con parámetros 3D, R09 y recurso inválido);
`db:check` 134/134, `typecheck` y `build` limpios. Se actualizaron el README raíz,
`db/README.md`, la navegación y el listado de pendientes.

L15 — 01/12: T11 de Edwin, reportes en la app, búsqueda avanzada y observatorio. Se agregaron
`src/server/reportes.ts` con los DTO de R-01 a R-04 y los catálogos de filtros,
`src/server/observatorio.ts` con los agregados de VA-06, `src/server/busqueda.ts` con la
búsqueda de VA-01 y las rutas `GET /api/reportes`, `GET /api/reportes/:reporte`,
`GET /api/observatorio` y `GET /api/buscar`. Las pantallas `/reportes/r-01` y `/reportes/r-02`
se reescribieron contra la API real (antes usaban los seeds del scaffold), se crearon
`/reportes/r-03`, `/reportes/r-04`, `/reportes/observatorio` y `/buscar`, y R-05 quedó intacta
porque pertenece a Axel. R-01 valida el período en la API antes de llamar a la función para
devolver 400 con el campo `desde` en vez de un 500; R-02 usa la parroquia del hito o la vía
como zona; R-03 clasifica la conservación con las seis etiquetas de la función; R-04 concatena
idiomas y especialidades. VA-01 combina nombre, categoría, estado operativo, día y hora con
radio Haversine: los hitos entran si son de libre acceso o tienen franja ese día, las rutas si
contienen un hito en el estado pedido y todos los hitos de su itinerario están disponibles; el
orden es relevancia del nombre (prefijo 3, contiene 2) y luego cercanía. VA-06 arma la serie
diaria, la afluencia por zona, la conservación por estado operativo y la demanda de servicios,
con gráficos Recharts, tabla y export CSV. Las constantes de días y estados operativos se
movieron a `src/lib/hitos-constantes.ts` para que el cliente las importe sin arrastrar `pg`;
`src/server/hitos.ts` las reexporta sin cambiar su contrato. Verificación: `api:check` pasó de
135 a 161 comprobaciones (26 nuevas: catálogos de reportes, R-01 con período válido, invertido
y con formato inválido, R-02 con filtros, R-03 con los 9 hitos de la corrida y filtro por
estado, R-04 con idiomas y rutas asignadas, 404 de reporte desconocido, VA-06 con serie de 7
días, período invertido y filtro por zona, y VA-01 con filtros combinados, disponibilidad
horaria, radio Haversine, orden por relevancia y validaciones); `db:check` 134/134,
`typecheck` y `build` limpios. Se actualizaron el README raíz y la navegación.
Risk: none — endpoints y pantallas de solo lectura; el movimiento de constantes conserva los
mismos exports y lo cubren las 161 comprobaciones de la API.

L16 — 01/12: T11 cerrado con el commit `6cf8e0c` (autor Ewin28) y T12 preparado. El README
raíz quedó con el paso a paso completo (instalación, opción con PostgreSQL instalado y opción
embebida, `.env.local`, build de producción), el ambiente único de desarrollo (Windows 11 Home
de 64 bits, Node.js 24.16.0, npm 11.13.0, PostgreSQL 17.10 en `localhost:5432`) y el SGBD
(PostgreSQL 17.10, compatible con 13 o superior), además de las pantallas y endpoints nuevos de
R-01 a R-04, VA-01 y VA-06. Verificación final de la entrega: `db:check` 134/134, `api:check`
161/161, `typecheck` y `build` limpios. El historial conserva commits de Edwin y Axel en seis
fechas distintas (23, 24, 25, 28 y 29/11 y 01/12). El correo de entrega se prepara con el asunto
exacto `Segunda entrega proyecto grupo X NRC Y` y el enlace
`https://github.com/Ewin28/RutasVenezuela`; lo envía el grupo antes del 7/12 con el número de
grupo y el NRC reales. Pendiente de Axel: R-05 a R-08, VA-03 y VA-04.

L17 — 02/12: aclaración de la profesora sobre los reportes. Texto transcripto por el usuario:

"Para esta entrega, es indispensable que el repositorio contenga de forma organizada lo
siguiente:

La Aplicación Web: El código fuente completo de la implementación del proyecto (CRUD,
interfaces, algoritmos, etc.) según la lista de requisitos y el plan.
Archivo README: Un documento que indique de forma clara y detallada el paso a paso necesario
para desplegar y ejecutar la aplicación.
Scripts de la Base de Datos Completos: La entrega debe incluir los scripts completos de la base
de datos que abarquen las sentencias de creación, eliminación, inserción y modificación de
tablas, asegurando la automatización de las reglas de integridad implícitas y explícitas
mediante los mecanismos nativos del sistema de gestión de bases de datos elegido. Asimismo, se
requiere la implementación en PL/SQL de restricciones, triggers, procedimientos almacenados y
funciones, acompañada obligatoriamente de un script con datos de prueba registrados en cada una
de las entidades, ya que la ausencia de esta carga inicial impedirá proceder con la revisión del
proyecto. Finalmente, se deben adjuntar los archivos fuente o ejecutables de todos los reportes
del sistema, incluyendo tanto los archivos ejecutables o plantillas generadas mediante motores
de informes (como JasperReports o jsreport) o los reportes nativos integrados en la aplicación
web. También debe incluir la implementación en el sistema gestor de la seguridad que aplique al
negocio (roles, cuentas de usuario, privilegios de sistema y privilegios sobre objetos)."

Conclusión: los reportes nativos de la aplicación web son una opción válida de la consigna. No
hace falta integrar JasperReports ni jsreport: la fuente de cada reporte es su función SQL y su
pantalla en `src/app/reportes/`. El hueco real es la cobertura: R-01 a R-04 están conectados,
R-05 sigue con datos en memoria y R-06 a R-08 no existen todavía; los cuatro son de Axel según
el reparto. Se actualizaron S3 y el README para dejar explícita la opción nativa.

L18 — 02/12: R-05 a R-08 y VA-03 implementados. Para la defensa, emitir, verificar,
canjear y volver a verificar una credencial. Mostrar un intento con firma inválida y
los resultados en la bitácora. En SQL, explicar el trigger que protege el identificador,
la función que inserta la auditoría y el procedimiento `canjear_credencial` que cambia
el estado. Pasaron 145 pruebas SQL y 173 de API en PGlite. Queda la instalación final
sobre PostgreSQL 17 para el sábado.

L19 — 03/12: rediseño visual para la presentación, pedido por el usuario: "puedes hacer que el
front se vea mas agradable para un proyecto". Se cambió la paleta a verde azulado con acentos
dorados (`#0e5f63`, `#f3f5f1`, `#12242c`), se rehízo el shell con encabezado en degradado,
marca, migas de pan, menú móvil y barra lateral con iconos por sección, y se pulieron las
tarjetas, botones, campos, chips y estados de carga compartidos. El panel agrupa los módulos en
tres columnas de tarjetas sin huecos, y las pantallas CRUD usan formulario y tabla lado a lado
con la columna de acciones fija a la derecha para que siempre sea alcanzable; los campos largos
o sensibles (permiso sanitario, cuenta bancaria, idioma nativo, grupo sanguíneo, especialidades
e idiomas del guía, accesibilidad del visitante) quedan solo en el formulario para que la tabla
no se corte. Los gráficos de R-01 y VA-06 usan la paleta nueva, sin animación y con topes de
ancho de barra. Verificación: 24/24 pantallas responden 200, capturas headless de 1440 y 390 px
revisadas, `db:check` 134/134, `api:check` 161/161, `typecheck` y `build` limpios. Commit
`7c49d99`, pendiente de push. Risk: none — cambios de presentación; los endpoints, consultas y
contratos de la API no cambian y las 161 comprobaciones lo confirman.

L20 — 03/12: segundo pedido del usuario sobre la presentación: "si quiero que tenga varios
roles porque, ok estamos en empleado pero tambien debo tener la vista de usuario". Se agregó el
portal de visitante como segundo modo de la misma aplicación: `/explorar` con catálogo público
de rutas e hitos, búsqueda por nombre, zona o categoría y filtros por categoría, estado y
dificultad; `/explorar/rutas/:clave` con itinerario, categorías, guías, nombres de vías y enlace
a Google Maps; y `/explorar/hitos/:clave` con estado operativo, horarios, coordenadas,
calificación y las rutas que pasan por el lugar. El encabezado de gestión suma "Modo visitante"
y el del portal suma "Modo gestión", así que el cambio de rol es visible en ambos sentidos. El
portal es de solo lectura y reutiliza `listRutas`, `listHitos`, `getRuta` y `getHito`; no se
tocaron endpoints ni contratos. Las claves de ruta en la URL usan `nombre~municipio~estado` para
que sean legibles. Verificación: las tres pantallas responden 200, capturas headless de 1440 y
500 px revisadas, sin warnings de React en consola, `db:check` 134/134, `api:check` 161/161,
`typecheck` y `build` limpios. Commit `1a7a423`, pendiente de push. Risk: none — pantallas
nuevas de solo lectura; el backoffice y la API quedan igual.

L21 — 03/12: pedido del usuario: "quiero que tengamos algo que sea como una parte de iniciar
sesion que inicie como el empleador, y luego una session para el visitante". Se agregó
`/ingresar` con dos pestañas: Empleado (cuentas COMERCIO, GUIA o INSTITUCION) y Visitante
(cuentas VISITANTE). El login consulta `usuario`, verifica el hash scrypt de `contrasena` y
responde 401 si la clave no coincide o 403 si la cuenta no corresponde a la pestaña. La sesión
viaja en una cookie `rv_sesion` HttpOnly, SameSite=Lax, firmada con HMAC-SHA256 y con
vencimiento de 8 horas; el secreto sale de `SESSION_SECRET` y, si falta, se usa uno de
desarrollo. El proxy de Next manda al login sin sesión, impide que un visitante abra el
backoffice y deja que un empleado previsualice `/explorar`. Los dos shells muestran el nombre y
el tipo de cuenta, y suman "Salir". La semilla `db/03_seed.sql` cambió los hashes bcrypt de
relleno por hashes scrypt reales: todas las cuentas de ejemplo usan `demo1234`. La API HTTP
sigue abierta para las pruebas y la seguridad de la base no cambió. Verificación: `db:check`
134/134, `api:check` 171/171 (10 casos nuevos de sesión, más el login de un usuario creado por
la API), `typecheck` y `build` limpios; 13 comprobaciones HTTP de redirección, guardas, cookie
manipulada y logout; capturas de `/ingresar` y de los dos modos en 1440 y 500 px. Commit
`8dfaac2`, pendiente de push. Risk: item 2 (seguridad) — autenticación y sesiones; verificado
con pruebas automatizadas y en navegador, sin verificador independiente por el límite de
subagentes.

L22 — Revisión contra el mensaje de Marlene. El formulario de Hitos era la única tabla
sin búsqueda, orden y paginado. Ya usa el componente de tablas del resto de la web.
Se reinstaló el proyecto dos veces en una base de prueba de PostgreSQL 17.12 con la
base de defensa en el mismo servidor. Las cuentas, contraseñas y la base de defensa
se conservaron. Se comprobaron 37 tablas con datos de prueba, 149 casos de base de
datos y 190 de API. Los reportes R-01 a R-08 están integrados a la aplicación. El
equipo aún debe confirmar que Marlene puede abrir el repositorio y enviar el enlace
con el asunto y los datos que ella pidió.

L23 — 04/12: revisión pedida por el usuario: "revisa lo que commiteo mi compáñero y verifica
si no hicimos lo mismo". Axel pusheó 21 commits a `main` (R-05 a R-08 con dashboards y CSV,
VA-03 con firma local y auditoría, VA-04 con checkpoints e historial, endurecimiento de
seguridad, ejercicios y guion de defensa). No hay duplicación funcional: en su `main` no
existe ningún archivo de sesión, login ni `proxy.ts`, y sus reportes y funcionalidades son
disjuntos de los nuestros. El solapamiento fue textual en seis archivos y se resolvió en el
merge `f5c90af`; el log se renumeró porque ambos usamos L17 y L18.

Hallazgo real: `acdc7ab` revocó `SELECT` sobre `usuario` a `rv_lectura` y dejó la columna
`contrasena` fuera de los permisos por columna. `rv_app` hereda de `rv_lectura`, así que el
login de T15 fallaba con `permission denied for table usuario` contra PostgreSQL instalado
con `rv_app`; en PGlite no se notaba porque `dev:local` conecta como `postgres`. El usuario
eligió la opción A: `GRANT SELECT (contrasena) ON usuario TO rv_app`, sin tocar el bloqueo
de `rv_lectura`, los reportes ni `rv_analista`. La aserción de `db-check` que exigía lo
contrario se actualizó y se agregaron dos pruebas funcionales con `SET ROLE`: la app lee el
hash y el analista no. Verificación: `db:check` 151/151, `api:check` 200/200 (190 de Axel más
10 de sesión), `typecheck` y `build` limpios. La base local `.pglite` se recreó desde cero
porque el esquema pasó de 35 a 37 tablas; el respaldo quedó en `.pglite.old-20261204`.
Commit `b4b14a8`, pendiente de push. Risk: item 2 (seguridad) — privilegios de la cuenta de
la aplicación; verificado con pruebas de privilegios y de ejecución, sin verificador
independiente por el límite de subagentes.

L24 — 04/12: revisión nativa del rango `f5c90af..429227c` (base `f5c90af`, cinco archivos, 49
líneas). `gentle-ai review assess` dio `review_due: high_risk` con el ítem 2 escalado; el
usuario eligió "Revisar este cambio" y la transacción se creó con los lentes
`review-risk`, `review-readability` y `review-reliability`. Los tres resultados se admitieron
y el ciclo terminó en `approved` con el reconocimiento ejecutado: autoridad quemada en el
lineage `review-c46fd44589be23b7`. Hallazgos no bloqueantes que quedan como seguimiento:
riesgo (WARNING) — `rv_app` puede leer el hash de todas las cuentas, no solo la que intenta
entrar; es el alcance de la opción A elegida; legibilidad (WARNING) — `db/README.md` y este
log describen la herencia de `rv_app` de dos formas distintas; confiabilidad (SUGGESTION) —
falta una aserción funcional para `rv_lectura` y los reportes, y una aserción de API que
confirme que ninguna respuesta incluye el hash. No se aplicaron todavía.

L25 — 04/12: auditoría del itinerario pedida por el usuario: "revisa el itinerario de que es lo
que falta en el proyecto, si no falta nada se hace push de una". Resultado: no falta ningún
requisito de S1 a S10. S1 y S6: todas las tablas de la aplicación salen de `DataTable`, que
aporta paginado, búsqueda y orden; el único `<table>` del código está dentro de ese
componente y `/comercial/verificar` es un formulario. S3: los cuatro scripts cubren creación,
eliminación, inserción y modificación (`ALTER TABLE` de VA-03 y VA-04 en `02_schema.sql`),
`db:check` verifica que todas las tablas tengan datos de prueba, y la seguridad está en
`04_seguridad.sql`. S8: los commits locales salen de la cuenta de Edwin y los de Axel ya están
en `main`. Se corrigieron tres inconsistencias de documentación: el conteo de tablas del
README (35 y 36 → 37), la fila de `rv_app` que estaba en la tabla de roles de grupo y la
cadena de herencia (`rv_app` → `rv_operador` → `rv_reporte` → `rv_lectura`), y la descripción
de `02_schema.sql` que no mencionaba las modificaciones. Queda fuera del repositorio: el
asunto del correo con el grupo y el NRC reales, confirmar que Marlene abre el repositorio, la
reinstalación del sábado 5/12 y el simulacro del domingo 6/12.

