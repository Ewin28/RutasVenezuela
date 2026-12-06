# Simulacro de defensa de RutasVenezuela

## Preparar la computadora

1. Tener PostgreSQL 17 y pgAdmin 4. En Windows, el paquete de EDB incluye ambos.
   [Descarga oficial](https://www.postgresql.org/download/windows/).
2. Crear una base de ensayo, por ejemplo `rutasvenezuela_defensa`. Aplicar
   `db/01_drop.sql`, `db/02_schema.sql`, `db/03_seed.sql` y `db/04_seguridad.sql`
   en ese orden, como propietario de esa base. `01_drop.sql` borra los objetos del
   proyecto en la base seleccionada. Los pasos de instalación están en el [README](../README.md).
3. Configurar `DATABASE_URL` en `.env.local` con la cuenta `rv_app` y conservar la clave
   `CREDENCIAL_FIRMA_CLAVE` entre reinicios. Abrir la web y comprobar en `/api/salud`
   que `database` aparezca como `conectada`.
4. En pgAdmin, registrar el servidor local con el mismo host, puerto y base que usa
   la app. Preparar dos conexiones para el mismo servidor, una como `rv_admin`
   y otra como `rv_analista`. Abrir `db/defensa_consultas.sql` en **Query Tool**
   y ejecutar un bloque por vez. En el árbol de la base, **Schemas → public →
   Tables** muestra los datos y restricciones de cada tabla.
   [Documentación de Query Tool](https://www.pgadmin.org/docs/pgadmin4/latest/query_tool.html).

## Ensayo de 40 minutos

| Tiempo | Qué mostrar |
| --- | --- |
| 0–5 min | Explicar el caso de uso y mostrar la web, la respuesta de `/api/salud` y el servidor de pgAdmin. |
| 5–15 min | Abrir una ruta, buscar y ordenar la tabla, y mostrar el itinerario con sus hitos y paradas. Ejecutar el JOIN con la clave compuesta y explicar por qué se ordena por `orden`. |
| 15–25 min | Mostrar el reporte R-05 y su función. Emitir un pase, verificarlo, canjearlo y verificar de nuevo. En SQL, distinguir el `CALL` del procedimiento, el trigger de credencial y la función que registra el intento. |
| 25–33 min | Comparar `rv_app`, `rv_analista` y `rv_admin`. Mostrar la membresía y los permisos efectivos. Abrir la bitácora como `rv_admin` y comprobar que `rv_analista` sí lee rutas. |
| 33–40 min | Dejar tiempo para preguntas y consultas de la profesora. Alternarse para que ambos expliquen SQL, API y pantalla de un módulo propio. |

El código `CR-DEMO-01` queda emitido para el día de ejecución de la semilla.
Si hoy ya aparece vencido, emití un pase para el día del ensayo desde Comercial.
La práctica de `CALL` del archivo SQL usa `ROLLBACK` para poder repetir el canje.

## Demostrar el recorrido guiado

1. En **Comercial → Credenciales**, emití un pase para hoy al visitante con documento
   **V-23456789**, para **Plaza Bolívar**. Copiá el código firmado.
2. En **Monitoreo → Verificar recorrido**, elegí al mismo visitante y un guía u operador
   institucional. Abrí el recorrido **Centro Histórico de Caracas** que viene en
   la semilla, con la primera visita marcada y la duración mínima cumplida.
3. Registrá los hitos restantes, pegá el código y cerrá. La evaluación la publica el
   visitante, no el empleado: salí de la sesión, entrá a `/ingresar?modo=visitante`
   con la cuenta **USR-009** (Carlos Rangel, documento `V-23456789`, clave `demo1234`)
   y abrí **Mis evaluaciones** → *Publicar una evaluación*, eligiendo la ruta
   **Centro Histórico de Caracas**. En **Comunidad → Historial del visitante**, pegá
   el mismo pase y buscá el cierre y la evaluación.
4. Si te piden probar el mínimo, iniciá otro recorrido, marcá sus hitos y presentá
   una credencial válida. La base debe rechazar el cierre anticipado.

## Preguntas para practicar

- ¿Qué regla impide que una parada del itinerario apunte simultáneamente a un hito?
- ¿En qué se diferencian una función de reporte, un procedimiento de canje y un trigger?
- ¿Qué cuenta usa el backend y qué privilegios hereda? ¿Quién puede leer la bitácora?
- ¿Cómo sabés que lo que aparece en el frontend viene de PostgreSQL?
