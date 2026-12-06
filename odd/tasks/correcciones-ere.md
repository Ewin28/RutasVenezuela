# Correcciones del ERE pedidas por la profesora — Segunda Entrega

Objetivo: aplicar en el esquema, la API, la interfaz y las pruebas las correcciones que la
profesora hizo al ERE de la Primera Entrega y que son responsabilidad de Edwin. Rama `main`.
Entrega por commits de unidad de trabajo, uno por corrección. Runner: `npm run db:check`,
`npm run api:check`, `npm run typecheck` y `npm run build`.

## Specs

S1 — Módulo 1 · Visitantes. Texto de la profesora: "nro_documento: los documentos tienen
formatos distintos (cédula, pasaporte). Agregar tipo_documento y usar como clave
{tipo_documento, nro_documento}."

S2 — Módulo 3 · Hitos. Texto de la profesora: "Punto_anclaje es débil pero tiene código propio
('¿se acordó?', '¿por qué débil?'). O le quitamos el código o la dejamos fuerte." Decisión
adoptada: se deja fuerte, con `codigo` como clave primaria propia y el hito como referencia.

S3 — Módulo 6 · Vías y paradas. Texto de la profesora: "El equipamiento de Parada (techo,
iluminación, taquilla, vigilancia, estacionamiento, bicicletas) parecen booleanos. Cambiarlo a
atributo multivaluado o entidad Equipamiento." Decisión adoptada: atributo multivaluado
implementado como tabla `parada_equipamiento` con dominio cerrado.

S4 — Módulo 5 · Vías. Texto de la profesora: "No le queda clara la relación de Vía. Además, el
código de Vía ('¿se acordó?') parece inventado." Decisión adoptada: se documenta y justifica el
código como identificador interno, porque el enunciado no define uno para las vías y es la clave
que usan paradas, incidencias y rutas. Queda marcado para consultar con la profesora; quitarlo
cambiaría la clave de `via` y arrastraría a `parada`, `incidencia`, `ruta_via` y
`via_modo_permitido`.

S5 — Módulo 4 · Experiencias. Texto de la profesora: "Puso '¿cupo_max?' en Experiencia. Hay que
revisar si el cupo va ahí o en cada salida o fecha." Fuera del alcance de Edwin: es CRUD-05, de
Axel.

## Tasks

| ID | Tarea | Specs | Responsable | Fecha | Estado |
| --- | --- | --- | --- | --- | --- |
| T1 | Documentar y justificar el código de Vía | S4 | Edwin | 05/12 | hecho — comentario en `02_schema.sql` y sección "Clave de `via`" en `db/README.md`; queda anotado para consultar con la profesora |
| T2 | Equipamiento de parada como atributo multivaluado | S3 | Edwin | 05/12 | hecho — tabla `parada_equipamiento` con dominio cerrado, se quitaron los seis booleanos de `parada`; API y formulario usan `equipamiento: string[]`; `db:check` 153/153 y `api:check` 202/202 |
| T3 | Punto de anclaje como entidad fuerte | S2 | Edwin | 05/12 | hecho — `pk_punto_anclaje` pasa a `(codigo)` y el hito queda como clave foránea; la API usa el código como clave; `db:check` 155/155 y `api:check` 203/203 |
| T4 | `tipo_documento` en visitante y clave compuesta | S1 | Edwin, Axel | 05/12 | hecho por Axel — `tipo_documento` con clave `(tipo_documento, nro_documento)` y clave alternativa generada `documento_ref` para las referencias existentes |

## Log

L1 — 05/12: pedido del usuario: "si por favor", en respuesta a la propuesta de arrancar por las
cuatro correcciones del ERE que son responsabilidad de Edwin (tipo_documento en visitante,
Punto de anclaje, equipamiento de parada y código de Vía) y dejar el cupo de Experiencia para
Axel. Las decisiones de diseño de S2, S3 y S4 las tomó el asistente y quedan escritas arriba
para que el grupo las confirme con la profesora.
