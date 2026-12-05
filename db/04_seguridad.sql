-- ============================================================================
-- RutasVenezuela · 04_seguridad.sql
-- Roles, cuentas y privilegios del gestor (T09, requisito S7).
-- Ejecutar después de 03_seed.sql. Se puede aplicar más de una vez.
--
-- Modelo de privilegios
--   Roles de grupo (NOLOGIN), uno por módulo, con DML solo en sus tablas:
--     rv_territorio, rv_patrimonio, rv_movilidad, rv_actores,
--     rv_rutas, rv_comercial, rv_monitoreo, rv_comunidad.
--   rv_lectura        SELECT en todas las tablas.
--   rv_reporte        rv_lectura + EXECUTE de las funciones de reporte.
--   rv_operador       los ocho módulos + rv_reporte.
--   rv_administrador  rv_operador + TRUNCATE en todas las tablas.
--
--   Cuentas de acceso (LOGIN), todas sin privilegios de superusuario:
--     rv_app       rv_operador       aplicación web
--     rv_analista  rv_reporte        solo lectura y reportes
--     rv_admin     rv_administrador  mantenimiento
--
-- Solo las cuentas nuevas reciben contraseñas de demostración.
-- ============================================================================

SET client_encoding = 'UTF8';

-- 1. Roles de grupo ----------------------------------------------------------
DO $$
DECLARE
  nombre text;
BEGIN
  FOREACH nombre IN ARRAY ARRAY[
    'rv_lectura', 'rv_reporte', 'rv_operador', 'rv_administrador',
    'rv_territorio', 'rv_patrimonio', 'rv_movilidad', 'rv_actores',
    'rv_rutas', 'rv_comercial', 'rv_monitoreo', 'rv_comunidad'
  ] LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = nombre) THEN
      EXECUTE format('CREATE ROLE %I NOLOGIN', nombre);
    END IF;
  END LOOP;
END;
$$;

-- 2. Cuentas de acceso -------------------------------------------------------
DO $$
DECLARE
  nombre text;
BEGIN
  FOREACH nombre IN ARRAY ARRAY['rv_app', 'rv_analista', 'rv_admin'] LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = nombre) THEN
      EXECUTE format(
        'CREATE ROLE %I LOGIN INHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS PASSWORD %L',
        nombre, nombre || '_demo');
    END IF;
  END LOOP;
END;
$$;

-- 3. Privilegios del sistema -------------------------------------------------
-- Solo las cuentas del proyecto se conectan a la base y usan el esquema.
-- Ninguna puede crear objetos en public: el esquema lo administra postgres.
DO $$
BEGIN
  EXECUTE format('REVOKE ALL ON DATABASE %I FROM PUBLIC', current_database());
  EXECUTE format(
    'GRANT CONNECT ON DATABASE %I TO rv_app, rv_analista, rv_admin',
    current_database());
END;
$$;

REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO rv_lectura, rv_reporte, rv_operador, rv_administrador;

-- 4. Pertenencia a roles -----------------------------------------------------
GRANT rv_lectura TO rv_reporte;
GRANT rv_reporte TO rv_operador;
GRANT rv_operador TO rv_administrador;

GRANT rv_lectura TO rv_territorio, rv_patrimonio, rv_movilidad, rv_actores,
  rv_rutas, rv_comercial, rv_monitoreo, rv_comunidad;
GRANT rv_territorio, rv_patrimonio, rv_movilidad, rv_actores,
  rv_rutas, rv_comercial, rv_monitoreo, rv_comunidad TO rv_operador;

GRANT rv_operador TO rv_app;
GRANT rv_reporte TO rv_analista;
GRANT rv_administrador TO rv_admin;

-- 5. Privilegios sobre tablas ------------------------------------------------
-- Todos los módulos leen el padrón completo; cada uno escribe solo el suyo.
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO rv_lectura;

-- Los listados y la reportería pueden consultar datos operativos.
-- El hash solo se escribe desde la gestión de actores y los datos bancarios
-- se consultan desde ese módulo, fuera del rol del analista.
REVOKE SELECT ON usuario, comercio FROM rv_lectura;
GRANT SELECT (id_usuario, tipo, rif_comercio, id_guia, nro_documento, rif_institucion)
  ON usuario TO rv_lectura;
GRANT SELECT (rif, razon_social, categoria_comercial, aforo, permiso_sanitario, horario)
  ON comercio TO rv_lectura;
GRANT SELECT (cuenta_bancaria) ON comercio TO rv_actores;

-- La aplicación autentica a sus usuarios: necesita leer el hash de la cuenta que
-- intenta entrar para verificarlo en el servidor. El privilegio es solo de la cuenta
-- de la app; rv_lectura, los reportes y rv_analista siguen sin ver la columna.
GRANT SELECT (contrasena) ON usuario TO rv_app;

GRANT INSERT, UPDATE, DELETE ON estado, municipio, parroquia TO rv_territorio;
GRANT INSERT, UPDATE, DELETE ON categoria, hito, hito_categoria, hito_horario,
  evento, punto_anclaje TO rv_patrimonio;
GRANT INSERT, UPDATE, DELETE ON via, via_modo_permitido, parada, parada_cercana_hito,
  parada_equipamiento
  TO rv_movilidad;
GRANT INSERT, UPDATE, DELETE ON visitante, visitante_accesibilidad, guia,
  guia_especialidad, guia_idioma, comercio, institucion, validador, usuario
  TO rv_actores;
GRANT INSERT, UPDATE, DELETE ON ruta, ruta_categoria, ruta_guia, ruta_via,
  dinamica_preferencia_transporte, ruta_punto TO rv_rutas;
GRANT INSERT, UPDATE, DELETE ON experiencia, experiencia_incluye_hito, credencial
  TO rv_comercial;
GRANT INSERT, UPDATE, DELETE ON incidencia, recorrido, visita TO rv_monitoreo;
GRANT INSERT, UPDATE, DELETE ON evaluacion TO rv_comunidad;

GRANT TRUNCATE ON ALL TABLES IN SCHEMA public TO rv_administrador;

-- 6. Privilegios sobre funciones y procedimientos ---------------------------
-- Las funciones de trigger y de validación no quedan disponibles para PUBLIC.
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC;
REVOKE EXECUTE ON ALL PROCEDURES IN SCHEMA public FROM PUBLIC;

-- La aplicación ejecuta las funciones de negocio que sus triggers invocan.
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO rv_operador;

GRANT EXECUTE ON FUNCTION reporte_afluencia_ruta(date, date) TO rv_reporte;
GRANT EXECUTE ON FUNCTION reporte_incidencias_zona(text, text) TO rv_reporte;
GRANT EXECUTE ON FUNCTION reporte_conservacion_hitos(text, text) TO rv_reporte;
GRANT EXECUTE ON FUNCTION reporte_guias_certificados(text, text, text) TO rv_reporte;

GRANT EXECUTE ON FUNCTION reporte_experiencias_vigentes(date, date, text) TO rv_reporte;
GRANT EXECUTE ON FUNCTION reporte_evaluaciones_seguridad(date, date, text) TO rv_reporte;
GRANT EXECUTE ON FUNCTION reporte_paradas_operativas(text, text) TO rv_reporte;
GRANT EXECUTE ON FUNCTION reporte_comercios_aliados(date, text) TO rv_reporte;

GRANT EXECUTE ON PROCEDURE reemplazar_itinerario(text, text, text, jsonb)
  TO rv_rutas;
GRANT EXECUTE ON PROCEDURE reemplazar_horarios_hito(text, text, text, text, jsonb)
  TO rv_patrimonio;
GRANT EXECUTE ON PROCEDURE canjear_credencial(text, text) TO rv_comercial;
GRANT EXECUTE ON PROCEDURE gestionar_incidencia(integer, text, text, text, timestamp, text)
  TO rv_monitoreo;
GRANT EXECUTE ON PROCEDURE completar_recorrido(text, timestamp) TO rv_monitoreo;

REVOKE SELECT ON intento_verificacion_credencial FROM rv_lectura;
GRANT SELECT ON intento_verificacion_credencial TO rv_administrador;
REVOKE TRUNCATE ON intento_verificacion_credencial FROM rv_administrador;
REVOKE EXECUTE ON FUNCTION registrar_verificacion_credencial(text, text, uuid, text) FROM rv_operador;
GRANT EXECUTE ON FUNCTION registrar_verificacion_credencial(text, text, uuid, text) TO rv_comercial;

-- VA-04: la aplicación registra o cierra recorridos guiados mediante rutinas.
REVOKE INSERT, UPDATE ON recorrido FROM rv_monitoreo;
GRANT INSERT (nro_documento, fecha_hora, nombre_ruta, municipio_ruta, estado_ruta)
  ON recorrido TO rv_monitoreo;
REVOKE TRUNCATE ON recorrido_hito FROM rv_administrador;
REVOKE EXECUTE ON FUNCTION iniciar_recorrido_guiado(text, text, text, text, text),
  validar_operador_recorrido(text) FROM rv_operador;
GRANT EXECUTE ON FUNCTION iniciar_recorrido_guiado(text, text, text, text, text) TO rv_monitoreo;
GRANT EXECUTE ON PROCEDURE marcar_hito_recorrido(text, timestamp, integer, text),
  cerrar_recorrido_guiado(text, timestamp, text, uuid) TO rv_monitoreo;
