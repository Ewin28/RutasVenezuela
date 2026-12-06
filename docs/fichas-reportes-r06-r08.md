# Fichas de reportes R-06, R-07 y R-08 — Segunda Entrega

**Responsable.** Axel · Proyecto Rutas Venezuela.

Estas fichas complementan la sección de reportes de la primera entrega. Las capturas proceden de la aplicación local con los datos de demostración de PostgreSQL. Las tres pantallas permiten buscar, ordenar por columna y paginar de 8 en 8. El CSV exporta todas las filas devueltas por los filtros del servidor, con las columnas visibles en el mismo orden. La búsqueda de la tabla actúa en pantalla.

---

## R-06 — Evaluaciones y seguridad percibida

**Requisito.** Consolidar calificaciones y comentarios, incluido el índice de seguridad percibida por ruta y por hito, para detectar problemas de calidad.

**Rol interesado.** Operadores turísticos y responsables del monitoreo de calidad y seguridad.

**Fuente.** `reporte_evaluaciones_seguridad(p_desde date, p_hasta date, p_tipo text)` en `db/02_schema.sql` · `GET /api/reportes/r-06` · pantalla `/reportes/r-06`.

**Filtros.** Desde y Hasta delimitan las fechas de emisión, ambos días incluidos. Por defecto se muestran los últimos 30 días, incluido hoy. Tipo de lugar ofrece Hitos y rutas, Hito o Ruta. La búsqueda de la tabla abarca el nombre, la zona y los comentarios.

### Estructura visual

Encabezado del reporte → filtros de fecha y tipo con Exportar CSV → detalle con buscador, promedios y comentarios desplegables por fila.

![Captura real de R-06](capturas/ficha-r-06.jpg)

### Definición de los datos de salida

| # | Columna | Tipo | Origen / definición |
| --- | --- | --- | --- |
| 1 | Tipo | texto | Hito o Ruta, según el lugar asociado en `evaluacion`. |
| 2 | Lugar o ruta | texto | Nombre del hito o de la ruta evaluada. |
| 3 | Zona | texto | Parroquia, municipio y estado para hitos. Municipio y estado para rutas. |
| 4 | Evaluaciones | entero | Cantidad de evaluaciones verificadas del grupo dentro del período. |
| 5 | Calificación (1–5) | numérico | Promedio de `evaluacion.calificacion`, redondeado a dos decimales. |
| 6 | Seguridad (1–5) | numérico | Promedio de `evaluacion.indice_seguridad`, redondeado a dos decimales. |
| 7 | Comentarios | lista de texto | `evaluacion.opinion`, de más reciente a más antigua, con desempate por código descendente. El CSV usa saltos de línea dentro de la celda. |

**Agrupación y exportación.** Una fila por clave completa del hito o de la ruta con evaluaciones verificadas. La API incluye esa identidad en `id` (JSON). Archivo `r-06.csv`.

---

## R-07 — Estado de paradas de transporte

**Requisito.** Consolidar el estado de las paradas activas, en mantenimiento y fuera de servicio, con su ubicación y vía asociada, para apoyar el mantenimiento de la red de transporte.

**Rol interesado.** Operadores de transporte y responsables del mantenimiento de la red.

**Fuente.** `reporte_paradas_operativas(p_estado text, p_modalidad text)` en `db/02_schema.sql` · `GET /api/reportes/r-07` · pantalla `/reportes/r-07`.

**Filtros.** Estado operativo (activa, en mantenimiento o fuera de servicio) y modalidad (metro, autobús urbano, embarcadero lacustre, embarcadero costero o transporte por cable). Ambos permiten ver todos los valores. La búsqueda abarca código, parada, vía, modalidad y estado.

### Estructura visual

Encabezado del reporte → filtros y Exportar CSV → conteos por estado sobre las paradas devueltas por el servidor → detalle con buscador, estado destacado, vía y coordenadas.

![Captura real de R-07](capturas/ficha-r-07.jpg)

### Definición de los datos de salida

| # | Columna | Tipo | Origen / definición |
| --- | --- | --- | --- |
| 1 | Código | texto | Código oficial de la parada (`parada.codigo_oficial`). |
| 2 | Parada | texto | Nombre de la parada (`parada.nombre`). |
| 3 | Modalidad | texto | Modalidad de transporte de la parada (`parada.modalidad`). |
| 4 | Estado | texto | Estado operativo de la parada (`parada.estado_operativo`). |
| 5 | Vía | texto | Nombre de la vía vinculada mediante `parada.codigo_via`. |
| 6 | Estado de la vía | texto | Estado de la vía asociada (`via.estado`). |
| 7 | Latitud | numérico | Latitud de la parada en grados decimales. |
| 8 | Longitud | numérico | Longitud de la parada en grados decimales. |
| 9 | Elevación (m) | numérico o vacío | Elevación de la parada en metros. |

**Agrupación y exportación.** Una fila por código oficial de parada. Archivo `r-07.csv`.

---

## R-08 — Comercios aliados

**Requisito.** Registrar los comercios aliados por tipo, aforo, horario y experiencias activas para apoyar la dinamización de la economía local.

**Rol interesado.** Operadores turísticos y responsables de las alianzas con comercios locales.

**Fuente.** `reporte_comercios_aliados(p_fecha date, p_categoria text)` en `db/02_schema.sql` · `GET /api/reportes/r-08` · pantalla `/reportes/r-08`.

**Filtros.** Fecha de consulta (hoy por defecto) y categoría comercial (todas o una del catálogo de comercios). La fecha determina cuáles experiencias están vigentes. La búsqueda abarca comercio, RIF, categoría y títulos de experiencias.

### Estructura visual

Encabezado del reporte → filtros de fecha y categoría con Exportar CSV → detalle con buscador, información del comercio y conteo y títulos de experiencias vigentes.

![Captura real de R-08](capturas/ficha-r-08.jpg)

### Definición de los datos de salida

| # | Columna | Tipo | Origen / definición |
| --- | --- | --- | --- |
| 1 | RIF | texto | Identificador fiscal (`comercio.rif`). |
| 2 | Comercio | texto | Razón social (`comercio.razon_social`). |
| 3 | Categoría | texto | Categoría del comercio (`comercio.categoria_comercial`). |
| 4 | Aforo | entero | Capacidad registrada (`comercio.aforo`). |
| 5 | Horario | texto | Horario registrado (`comercio.horario`). |
| 6 | Experiencias vigentes | entero | Total de experiencias del comercio cuya fecha de activación y vencimiento incluye la fecha consultada. |
| 7 | Experiencias | lista de texto | Títulos de las experiencias vigentes en orden alfabético, con desempate por identificador. Pantalla y CSV separan los títulos con punto y coma. |

**Agrupación y exportación.** Una fila por RIF. Los comercios sin experiencias vigentes tienen conteo cero y lista vacía. Archivo `r-08.csv`.
