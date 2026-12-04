-- RutasVenezuela · Consultas para el simulacro
-- Abrir en Query Tool sobre la base de demostración. Ejecutar un bloque a la vez.

-- 1. Mostrar qué servidor, base y cuenta usa esta pestaña.
SELECT current_database() AS base, current_user AS cuenta,
       current_setting('server_version') AS version_postgresql;

-- 2. Mostrar la secuencia de hitos y paradas. El JOIN usa la clave completa de la ruta.
SELECT r.nombre_ruta, r.municipio_ruta, r.estado_ruta, p.orden,
       CASE WHEN p.nombre_hito IS NULL THEN 'Parada' ELSE 'Hito' END AS tipo,
       coalesce(p.nombre_hito, p.codigo_oficial) AS punto
FROM ruta AS r
JOIN ruta_punto AS p USING (nombre_ruta, municipio_ruta, estado_ruta)
ORDER BY r.nombre_ruta, r.municipio_ruta, r.estado_ruta, p.orden;

-- 3. Mostrar la función detrás del reporte R-05 y el estado calculado de un pase.
WITH hoy AS (
  SELECT (now() AT TIME ZONE 'America/Caracas')::date AS fecha
)
SELECT reporte.*
FROM hoy
CROSS JOIN LATERAL reporte_experiencias_vigentes(hoy.fecha, hoy.fecha, NULL) AS reporte;
SELECT codigo, estado AS estado_guardado,
       estado_credencial(estado, fecha_hora_visita) AS estado_actual
FROM credencial
ORDER BY codigo;

-- 4. Localizar un trigger y un procedimiento que se ejecuta con CALL.
SELECT pg_get_triggerdef(oid) AS definicion
FROM pg_trigger
WHERE tgrelid = 'public.credencial'::regclass
  AND tgname = 'verificar_credencial_cambio';
SELECT pg_get_functiondef('public.canjear_credencial(text,text)'::regprocedure)
       AS definicion;

-- 5. Mostrar los roles asignados directamente a cada cuenta del proyecto.
SELECT cuenta.rolname AS cuenta, otorgado.rolname AS rol_asignado,
       cuenta.rolsuper AS superusuario, cuenta.rolcreatedb AS crea_bases,
       cuenta.rolcreaterole AS crea_roles
FROM pg_roles AS cuenta
JOIN pg_auth_members AS membresia ON membresia.member = cuenta.oid
JOIN pg_roles AS otorgado ON otorgado.oid = membresia.roleid
WHERE cuenta.rolname IN ('rv_app', 'rv_analista', 'rv_admin')
ORDER BY cuenta.rolname, otorgado.rolname;

-- 6. Comparar permisos efectivos, incluidos los heredados.
SELECT rolname AS cuenta,
       has_table_privilege(rolname, 'public.ruta', 'SELECT') AS lee_rutas,
       has_table_privilege(rolname, 'public.ruta', 'INSERT') AS crea_rutas,
       has_table_privilege(rolname, 'public.ruta', 'TRUNCATE') AS vacia_rutas,
       has_column_privilege(rolname, 'public.usuario', 'contrasena', 'SELECT') AS lee_hashes,
       has_column_privilege(rolname, 'public.comercio', 'cuenta_bancaria', 'SELECT') AS lee_cuentas_bancarias,
       has_table_privilege(rolname, 'public.intento_verificacion_credencial', 'SELECT') AS lee_bitacora
FROM pg_roles
WHERE rolname IN ('rv_app', 'rv_analista', 'rv_admin')
ORDER BY rolname;

-- 7. Desde la conexión rv_admin, revisar resultados después de usar el verificador web.
SELECT registrado_en, resultado
FROM intento_verificacion_credencial
ORDER BY id DESC
LIMIT 10;

-- 8. Practicar CALL desde rv_app mientras CR-DEMO-01 está vigente.
-- Seleccionar desde BEGIN hasta ROLLBACK para ejecutar solo esa selección.
/*
BEGIN;
CALL canjear_credencial('CR-DEMO-01', 'VAL-001');
SELECT codigo, estado, id_validador FROM credencial WHERE codigo = 'CR-DEMO-01';
ROLLBACK;
*/
