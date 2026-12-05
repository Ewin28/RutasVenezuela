# Fichas de reportes R-03 y R-04 — Segunda Entrega

Responsable: Edwin Li. Estas dos fichas completan el conjunto de maquetas y definiciones de salida
que el documento de la Primera Entrega (sección 3) presentaba solo para R-01, R-02 y R-05.
Las fichas se elaboran sobre los reportes nativos ya implementados en la aplicación web, con
capturas de las pantallas reales. Las fichas de R-06, R-07 y R-08 son responsabilidad de Axel.

---

## R-03 — Reporte de estado de conservación de hitos

**Requisito.** Las fundaciones de conservación necesitan un inventario actualizado del estado
operativo de los hitos, identificando cuáles están en restauración, clausurados temporalmente o
cerrados permanentemente, así como las incidencias asociadas a cada uno. Esta información guía
las acciones de preservación del patrimonio cultural y la priorización de inversiones.

**Rol interesado.** Fundaciones de conservación y entes de planificación urbana.

**Fuente.** Función de solo lectura `reporte_conservacion_hitos(p_estado text, p_parroquia text)`
en `db/02_schema.sql`, expuesta por `GET /api/reportes/r-03` y por la pantalla `/reportes/r-03`.

### Estructura visual (maqueta)

```
+------------------------------------------------------------------------------+
| Reporte R-03: Estado de conservación de hitos                                |
| Inventario del estado operativo con visitas, evaluaciones e incidencias.      |
+------------------------------------------------------------------------------+
| FILTROS                                                                      |
|  Estado [Todos v]   Parroquia [Todas v]   [Reintentar]        [Exportar CSV] |
+------------------------------------------------------------------------------+
| CLASIFICACIÓN DE CONSERVACIÓN                                                |
|  [Óptimo 4] [En observación 1] [En restauración 1] [Clausurado 1] [Fuera 1]  |
|  Regla de clasificación: cerrado permanente -> Fuera de servicio;             |
|  incidencia crítica activa -> Crítico; en restauración -> En restauración;   |
|  clausurado temporalmente -> Clausurado; otra incidencia activa ->            |
|  En observación; resto -> Óptimo.                                            |
+------------------------------------------------------------------------------+
| DETALLE                                                                      |
|  [Buscar hito, parroquia o clasificación...]                                 |
|  HITO | PARROQUIA | MUNICIPIO | ESTADO | EST. OPERATIVO | CONSERVACIÓN |      |
|  CALIFICACIÓN | VISITAS | EVALUACIONES | INCID. ACTIVAS | INCID. CRÍTICAS |   |
|  ÚLTIMA INCIDENCIA                                                           |
|  ... filas paginadas (8 por página), ordenables por columna ...              |
|  Mostrando 1-8 de 8 registros                                                 |
+------------------------------------------------------------------------------+
```

La captura real está en `capturas/ficha-r-03.png`.

### Definición de los datos de salida

| # | Columna | Tipo | Origen / definición |
| --- | --- | --- | --- |
| 1 | Hito | texto | `hito.nombre_hito` |
| 2 | Parroquia | texto | `hito.nombre_parroquia` |
| 3 | Municipio | texto | `hito.nombre_municipio` |
| 4 | Estado | texto | `hito.nombre_estado` |
| 5 | Estado operativo | texto | Dominio cerrado R02: disponible, en restauración, clausurado temporalmente, cerrado permanentemente |
| 6 | Conservación | texto calculado | Prioridad: fuera de servicio, crítico, en restauración, clausurado, en observación, óptimo |
| 7 | Calificación promedio | numérico 1,00–5,00 o vacío | Promedio de `evaluacion.calificacion` sobre el hito, mantenido por el trigger R06 |
| 8 | Visitas | entero | Cantidad de `visita` del hito |
| 9 | Evaluaciones | entero | Cantidad de `evaluacion` del hito |
| 10 | Incidencias activas | entero | Incidencias con estado Activa sobre el hito |
| 11 | Incidencias críticas | entero | Incidencias activas con severidad Crítico |
| 12 | Última incidencia | fecha y hora o vacío | `max(fecha_hora_deteccion)` de las incidencias del hito |

**Salida exportable.** `r-03-conservacion-hitos.csv`, con las doce columnas anteriores en el mismo
orden. La tabla de la interfaz ofrece paginado, búsqueda y ordenamiento dinámico por columna (S6).

---

## R-04 — Reporte de guías certificados

**Requisito.** La plataforma de acompañamiento requiere un listado de guías turísticos
certificados, filtrado por zona geográfica asignada, idiomas dominados y especialidades temáticas,
para que visitantes y operadores identifiquen rápidamente a los disponibles y sus credenciales
profesionales.

**Rol interesado.** Operadores de la plataforma de acompañamiento y visitantes.

**Fuente.** Función de solo lectura
`reporte_guias_certificados(p_zona text, p_idioma text, p_especialidad text)` en
`db/02_schema.sql`, expuesta por `GET /api/reportes/r-04` y por la pantalla `/reportes/r-04`.

### Estructura visual (maqueta)

```
+------------------------------------------------------------------------------+
| Reporte R-04: Guías certificados                                             |
| Listado filtrado por zona, idioma y especialidad, con sus rutas asignadas.    |
+------------------------------------------------------------------------------+
| FILTROS                                                                      |
|  Zona asignada [Todas v]  Idioma [Todos v]  Especialidad [Todas v]           |
|  [Reintentar]  [Exportar CSV]                                                |
+------------------------------------------------------------------------------+
| DETALLE                                                                      |
|  [Buscar guía, zona, idioma o especialidad...]                               |
|  GUÍA | RTN | LICENCIA | ACREDITACIÓN | ZONA ASIGNADA | TARIFA POR HORA |     |
|  AÑOS DE TRAYECTORIA | IDIOMAS | ESPECIALIDADES | RUTAS ASIGNADAS            |
|  ... filas paginadas (8 por página), ordenables por columna ...              |
|  Mostrando 1-3 de 3 registros                                                 |
+------------------------------------------------------------------------------+
```

La captura real está en `capturas/ficha-r-04.png`.

### Definición de los datos de salida

| # | Columna | Tipo | Origen / definición |
| --- | --- | --- | --- |
| 1 | Guía | texto | `guia.id_guia` |
| 2 | RTN | texto | Registro Turístico Nacional (`guia.rtn`) |
| 3 | Licencia | texto | `guia.licencia` (clave alterna junto con el RTN, T19) |
| 4 | Acreditación | texto | `guia.acreditacion` |
| 5 | Zona asignada | texto | `guia.zona_asignada`, coincidencia parcial en el filtro |
| 6 | Tarifa por hora | numérico con formato Bs | `guia.tarifa_hora` (dominio M46: mayor o igual que 0) |
| 7 | Años de trayectoria | entero | `guia.anios_trayectoria` (dominio M46) |
| 8 | Idiomas | lista de texto | `guia_idioma.idioma`; el filtro busca dentro de la lista |
| 9 | Especialidades | lista de texto | `guia_especialidad.especialidad`; el filtro busca dentro de la lista |
| 10 | Rutas asignadas | entero | Cantidad de `ruta_guia` del guía |

**Salida exportable.** `r-04-guias-certificados.csv`, con las diez columnas anteriores en el mismo
orden. La tabla de la interfaz ofrece paginado, búsqueda y ordenamiento dinámico por columna (S6).
