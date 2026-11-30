-- ============================================================================
-- RutasVenezuela · 01_drop.sql
-- Elimina las tablas del esquema inicial en orden inverso de dependencias.
-- Ejecutar antes de 02_schema.sql. No borra la base ni el esquema.
-- ============================================================================

SET client_encoding = 'UTF8';

DROP FUNCTION IF EXISTS reporte_guias_certificados(text, text, text);
DROP FUNCTION IF EXISTS reporte_conservacion_hitos(text, text);
DROP FUNCTION IF EXISTS reporte_incidencias_zona(text, text);
DROP FUNCTION IF EXISTS reporte_afluencia_ruta(date, date);
DROP PROCEDURE IF EXISTS reemplazar_horarios_hito(text, text, text, text, jsonb);
DROP FUNCTION IF EXISTS fn_evaluacion_actualiza_promedio() CASCADE;
DROP FUNCTION IF EXISTS calcular_calificacion_promedio(text, text, text, text);
DROP PROCEDURE IF EXISTS gestionar_incidencia(integer, text, text, text, timestamp, text);
DROP PROCEDURE IF EXISTS completar_recorrido(text, timestamp);
DROP FUNCTION IF EXISTS comprobar_evidencia_evaluacion() CASCADE;
DROP FUNCTION IF EXISTS controlar_incidencia() CASCADE;
DROP FUNCTION IF EXISTS validar_incidencias_usuario() CASCADE;
DROP FUNCTION IF EXISTS validar_reportante_incidencia(text, text, boolean);
DROP FUNCTION IF EXISTS incidencia_en_plazo(timestamp, timestamp);
DROP FUNCTION IF EXISTS evaluacion_tiene_evidencia(evaluacion);
DROP TABLE IF EXISTS evaluacion CASCADE;
DROP TABLE IF EXISTS visita CASCADE;
DROP TABLE IF EXISTS recorrido CASCADE;
DROP TABLE IF EXISTS incidencia CASCADE;

DROP PROCEDURE IF EXISTS canjear_credencial(text, text);
DROP FUNCTION IF EXISTS verificar_credencial() CASCADE;
DROP FUNCTION IF EXISTS estado_credencial(text, timestamp);
DROP FUNCTION IF EXISTS verificar_itinerario_experiencias() CASCADE;
DROP FUNCTION IF EXISTS verificar_cambio_experiencia() CASCADE;
DROP FUNCTION IF EXISTS validar_experiencia(integer) CASCADE;
DROP TABLE IF EXISTS credencial CASCADE;
DROP TABLE IF EXISTS experiencia_incluye_hito CASCADE;
DROP TABLE IF EXISTS experiencia CASCADE;

DROP PROCEDURE IF EXISTS reemplazar_itinerario(text, text, text, jsonb);
DROP FUNCTION IF EXISTS bloquear_cambios_itinerario() CASCADE;
DROP FUNCTION IF EXISTS verificar_catalogo_en_rutas() CASCADE;
DROP FUNCTION IF EXISTS verificar_cambio_ruta() CASCADE;
DROP FUNCTION IF EXISTS validar_ruta(text, text, text) CASCADE;
DROP TABLE IF EXISTS dinamica_preferencia_transporte CASCADE;
DROP TABLE IF EXISTS ruta_punto CASCADE;
DROP TABLE IF EXISTS ruta_via CASCADE;
DROP TABLE IF EXISTS ruta_guia CASCADE;
DROP TABLE IF EXISTS ruta_categoria CASCADE;
DROP TABLE IF EXISTS ruta CASCADE;

DROP TABLE IF EXISTS usuario CASCADE;
DROP TABLE IF EXISTS validador CASCADE;
DROP TABLE IF EXISTS guia_idioma CASCADE;
DROP TABLE IF EXISTS guia_especialidad CASCADE;
DROP TABLE IF EXISTS guia CASCADE;
DROP TABLE IF EXISTS visitante_accesibilidad CASCADE;
DROP TABLE IF EXISTS visitante CASCADE;
DROP TABLE IF EXISTS institucion CASCADE;
DROP TABLE IF EXISTS comercio CASCADE;
DROP TABLE IF EXISTS parada_cercana_hito CASCADE;
DROP TABLE IF EXISTS parada CASCADE;
DROP TABLE IF EXISTS via_modo_permitido CASCADE;
DROP TABLE IF EXISTS via CASCADE;
DROP TABLE IF EXISTS punto_anclaje CASCADE;
DROP TABLE IF EXISTS evento CASCADE;
DROP TABLE IF EXISTS hito_horario CASCADE;
DROP TABLE IF EXISTS hito_categoria CASCADE;
DROP TABLE IF EXISTS hito CASCADE;
DROP TABLE IF EXISTS parroquia CASCADE;
DROP TABLE IF EXISTS municipio CASCADE;
DROP TABLE IF EXISTS estado CASCADE;
DROP TABLE IF EXISTS categoria CASCADE;
