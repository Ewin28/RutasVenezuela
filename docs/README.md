# Documentación — RutasVenezuela

Documentos de la **Primera Entrega** de la cátedra Sistemas de Bases de Datos (INFO-02012),
UCAB. Son la fuente de verdad para el modelo de datos, los requisitos y las interfaces.

| Documento | Contenido |
| --- | --- |
| [RutasVenezuela_Proyecto_Entrega1_v10.pdf](RutasVenezuela_Proyecto_Entrega1_v10.pdf) | Planificación, requisitos y diseño conceptual: alcance operativo, mockups, cronograma y trazabilidad. |
| [RutasVenezuela_Restricciones_ERE_y_Modelo_Relacionalv7.pdf](RutasVenezuela_Restricciones_ERE_y_Modelo_Relacionalv7.pdf) | Catálogo R01–R46 de restricciones explícitas, traducción al modelo relacional (T01–T19, M01–M46) y claves foráneas justificadas. |

## Modelo ER corregido para la defensa

- [PDF para la defensa](RutasVenezuela-ER-corregido.pdf)
- [Diagrama editable](RutasVenezuela-ER-corregido.drawio)

El diagrama se generó del esquema de PostgreSQL 17.12. Contiene 38 tablas y 58 claves
foráneas repartidas en seis módulos. La clave de Visitante usa tipo y número. Vía
conserva un identificador interno, Experiencia limita los beneficiarios por credencial
y el equipamiento de Parada se registra como una relación multivaluada.

## Fichas de reportes pendientes del v10

- [Fichas R-03 y R-04 (PDF)](RutasVenezuela_Fichas_R03_R04.pdf) · [fuente editable](fichas-reportes-r03-r04.md)
- Capturas de las pantallas reales: [R-03](capturas/ficha-r-03.png) y [R-04](capturas/ficha-r-04.png)

Cada ficha contiene la estructura visual, los filtros y la definición de las columnas de salida
del reporte nativo implementado. R-03 (conservación de hitos) y R-04 (guías certificados) son de
Edwin; las fichas de R-06, R-07 y R-08 quedan a cargo de Axel.

## Qué define cada documento

### Entrega 1 — requisitos y diseño

- **2.1** 12 preguntas de negocio (P-01 … P-12).
- **2.2** 9 consultas complejas (C-01 … C-09), incluido el cálculo de distancia para AR.
- **2.3** CRUD de 22 entidades, agrupado en 5 patrones (Estado, Hito, Evento, Visitante,
  Credencial) más los CRUD específicos de Ruta, Punto de itinerario, Experiencia,
  Evaluación y Recorrido.
- **2.4** 6 funcionalidades de valor agregado (VA-01 … VA-06).
- **2.5** 8 reportes redactados como requisitos (R-01 … R-08).
- **3** Mockups: módulos Hito turístico, Ruta turística, Incidencia, Credencial digital y
  Evaluación; reportes R-01, R-02 y R-05. Cada módulo usa el patrón formulario + listado
  con búsqueda, filtros, orden por columna y paginado.
- **4** Cronograma por fases, trazabilidad funcionalidad/responsable/fecha y matriz de
  entregables.

### Restricciones y modelo relacional

- **1** Catálogo de 46 restricciones explícitas en lenguaje natural y lógica de primer
  orden, agrupadas en territorio y patrimonio, rutas e itinerarios, movilidad,
  experiencias y credenciales, incidencias, y evaluaciones y actores.
- **2** Traducción con el algoritmo de Elmasri y Navathe: relaciones, claves primarias,
  claves alternas, claves foráneas con su origen y las restricciones que afectan a cada
  relación.

## Uso previsto

Estos documentos se leen **antes** de escribir código de base de datos o de interfaz. Toda
regla de integridad que se implemente como `CHECK`, `UNIQUE`, `FOREIGN KEY`, trigger,
procedimiento o función debe poder rastrearse a un identificador `R##`, `T##` o `M##` de
este catálogo, y toda pantalla debe corresponder a un módulo de la sección 3.
