# Auditoría de la Segunda Entrega — huecos detectados y su implementación

Objetivo: cerrar los huecos que la auditoría de entidades dejó al descubierto y que son
responsabilidad de Edwin. Rama `main`. Entrega por commits de unidad de trabajo. Runner:
`npm run db:check`, `npm run api:check`, `npm run typecheck` y `npm run build`.

## Specs

S1 — CRUD de Categoría. El documento de la Primera Entrega define el patrón A con "Entidades
similares: Municipio, Parroquia y Categoría tienen un CRUD similar al de Estado" y el borrado
"solo si no tiene hitos". Hoy la categoría solo existe como catálogo de lectura y como filtro.

S2 — Ruta dinámica creada por el visitante. Enunciado: "rutas dinámicas creadas a la medida por
los propios visitantes mediante la selección personalizada de hitos, orden de visita y
preferencias de transporte". El esquema y la API ya lo soportan; falta el flujo del portal.

S3 — Consultas que no existen. Del documento de la Primera Entrega: C-01 "Dada una latitud,
longitud y elevación, ¿qué recursos 3D deben cargarse en la vista AR? (cálculo de distancia con
radio_activacion)", C-03 "Dada una ruta, ¿cuál es el tiempo estimado de llegada desde el inicio a
cada uno de sus hitos?", C-04 "¿Qué incidencias críticas están activas en las vías adyacentes a
una parada de transporte?", C-07 "Dado un punto de origen, ¿cuál es la secuencia ordenada de
paradas de transporte y hitos hasta un destino?", P-09 "¿Qué hitos comparten la misma coordenada
espacial?" y P-10 "¿Cuáles son los anclajes AR disponibles cerca de una ubicación?". Del
enunciado, las consultas indispensables 3, 5 y 6.

S4 — Participaciones (1,n) del modelo relacional: T01 "Todo estado tiene al menos un municipio",
T02 "Todo municipio tiene al menos una parroquia" y T03 "Todo hito pertenece al menos a una
categoría".

S5 — Filtros en el servidor. El documento define la lectura de cada CRUD con filtros: vías por
estado y tipo; paradas por modalidad, vía o estado operativo; rutas por tipo, municipio o
categoría; guías por zona, idioma o especialidad; comercios por categoría.

S6 — Volumen de datos de prueba. Enunciado: "Carga de datos de prueba con un volumen
significativo, realista y coherente referido al contexto turístico y urbano venezolano" y "La
ausencia de datos suficientes impedirá la correcta y completa evaluación".

S7 — Autoría explícita en los scripts. Enunciado: "especificando explícitamente la autoría de
cada integrante sobre los scripts, tablas o sentencias". Además, nueve restricciones están
implementadas sin su identificador y hay que etiquetarlas.

S8 — `tipo_documento` en visitante, corrección del ERE. Requiere coordinación con Axel porque
cambia las firmas de los procedimientos de VA-04.

S9 — Checklist del sábado 5: "Edición de evaluaciones. Confirmar la regla del emisor y el plazo, y alinear el código y el documento con lo acordado." Regla aplicada: solo el visitante que emitió la evaluación puede editarla y dentro de 7 días desde `fecha_emision`.

S10 — T08 del ERE: "Un mismo hito o parada no aparece en dos tuplas de PUNTO_ITINERARIO". En la implementación, `ruta_punto` absorbe PUNTO_ITINERARIO y debe impedir repetidos.

## Tasks

| ID | Tarea | Specs | Responsable | Fecha | Estado |
| --- | --- | --- | --- | --- | --- |
| T1 | CRUD de Categoría: endpoint, pantalla y menú | S1 | Edwin | 05/12 | hecho — `src/server/categorias.ts`, `/api/categorias`, hook `useCategorias` y pantalla `/patrimonio/categorias`; `db:check` 156/156 y `api:check` 211/211 |
| T2 | Ruta dinámica creada por el visitante | S2 | Edwin | 05/12 | hecho — la sesión guarda `documento`, `POST /api/rutas/mias` fija tipo y creador y deriva territorio, categorías y vías, y `/explorar/crear-ruta` arma el recorrido con "Mis rutas"; `api:check` 220/220 |
| T3 | Consultas C-01, C-03, C-04, C-07, P-09 y P-10 | S3 | Edwin | 05/12 | hecho — seis funciones de solo lectura en `02_schema.sql`, `src/server/consultas.ts`, `/api/consultas/:consulta` y la pantalla `/consultas`; `db:check` 163/163 y `api:check` 229/229 |
| T4 | Participaciones T01, T02 y T03 | S4 | Edwin | 05/12 | hecho — triggers diferidos `t01_t02_participacion_territorio` y `t03_hito_categoria`; el alta de estado y municipio crea el primer hijo en la misma transacción y el alta de hito exige categoría; `db:check` 169/169 |
| T5 | Filtros en el servidor de los módulos de Edwin | S5 | Edwin | 05/12 | hecho — `/api/movilidad` filtra vías por estado y tipo y paradas por modalidad, vía y estado; `/api/rutas` filtra por tipo, municipio y categoría; `api:check` 237/237 |
| T6 | Volumen de datos de prueba | S6 | Edwin, Axel | 06/12 | hecho — la semilla suma Lara, Mérida, Bolívar, Táchira y Zulia con sus municipios, parroquias, 10 hitos con horarios, 4 vías, 4 paradas, 2 eventos, 2 puntos de anclaje y 4 rutas fijas; queda en 8 estados, 8 municipios, 18 parroquias, 18 hitos, 9 vías, 9 paradas y 7 rutas. `db:check` 177/177 y `api:check` 260/260 |
| T7 | Autoría en los scripts y etiquetas de trazabilidad | S7 | Edwin | 05/12 | hecho — reparto de autoría en `02_schema.sql` y `db/README.md`, etiquetas M12 y M13 y notas de T01–T03; `db:check` 166/166 |
| T8 | `tipo_documento` en visitante | S8 | Edwin, Axel | 05/12 | hecho por Axel — `tipo_documento` con clave `(tipo_documento, nro_documento)` y clave alternativa `documento_ref` para las referencias existentes |
| T9 | Regla de edición de evaluaciones: emisor y plazo | S9 | Edwin, Axel | 06/12 | hecho — en Mis evaluaciones, el servidor obtiene el documento de la sesión del visitante, lo compara con el emisor registrado y aplica el plazo de siete días desde la emisión. |
| T10 | Itinerario sin puntos repetidos (T08) | S10 | Edwin | 06/12 | hecho — claves alternas `t08_ruta_punto_hito` y `t08_ruta_punto_parada`, rechazo en el constructor del visitante y dos casos en `db:check` |
| T11 | Cobertura de `rv_lectura` | S7 | Edwin | 06/12 | hecho — seis aserciones en `db:check`: lee el padrón y las rutas, no escribe, no lee el hash ni la bitácora y no ejecuta las funciones de reporte |
| T12 | Consultas complejas restantes: C-05, C-06 y C-09 | S3 | Edwin | 06/12 | hecho — `visitantes_actividad_verificada()`, `comercios_aliados_en_ruta(...)` y `experiencias_vigentes_en_ruta(...)` en `02_schema.sql`, con `/api/consultas/:consulta`, tres tarjetas en `/consultas` y pruebas en `db:check` y `api:check` |

## Log

L1 — 05/12: pedido del usuario: "bueno haz lo que falta ya le dire a axel que haga su parte",
en respuesta a la auditoría de entidades. Se implementan los huecos de responsabilidad de
Edwin; lo de Axel (cupo de Experiencia, Modelo ER corregido, filtros de sus módulos, etiquetas
de sus restricciones) queda a su cargo. `tipo_documento` se deja al final porque cambia las
firmas de los procedimientos de VA-04.

L2 — 05/12: pedido del usuario: "haz las que yo tenga que hacer y las de axel me los dices al final para decirle que los haga". Se prepararon las fichas de R-03 y R-04, pero se retiraron del repositorio a pedido del usuario: no son necesarias en `docs/`. R-06, R-07 y R-08 quedan para Axel.
