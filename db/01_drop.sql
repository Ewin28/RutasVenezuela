-- ============================================================================
-- RutasVenezuela · 01_drop.sql
-- Elimina las tablas del esquema inicial en orden inverso de dependencias.
-- Ejecutar solo en la base de prueba que se desea reiniciar.
-- Las cuentas y los roles del clúster se conservan entre reinicios.
-- ============================================================================

SET client_encoding = 'UTF8';

BEGIN;

DROP FUNCTION IF EXISTS validar_hito_categoria() CASCADE;
DROP FUNCTION IF EXISTS validar_participacion_territorio() CASCADE;
DROP FUNCTION IF EXISTS hitos_coordenada_repetida();
DROP FUNCTION IF EXISTS secuencia_origen_destino(text, text, text, text, text, text, text, text);
DROP FUNCTION IF EXISTS incidencias_criticas_de_parada(text);
DROP FUNCTION IF EXISTS tiempos_itinerario(text, text, text);
DROP FUNCTION IF EXISTS anclajes_cercanos(float8, float8, float8, float8);
DROP FUNCTION IF EXISTS distancia_metros(float8, float8, float8, float8);
DROP FUNCTION IF EXISTS visitantes_actividad_verificada();
DROP FUNCTION IF EXISTS comercios_aliados_en_ruta(text, text, text, date);
DROP FUNCTION IF EXISTS experiencias_vigentes_en_ruta(text, text, text, date);

DROP FUNCTION IF EXISTS fn_evento_valida_hito_operativo() CASCADE;
DROP FUNCTION IF EXISTS fn_hito_cierre_valida_eventos() CASCADE;
DROP FUNCTION IF EXISTS fn_hito_valida_libre_acceso() CASCADE;
DROP FUNCTION IF EXISTS fn_horario_borrado_actualiza_hito() CASCADE;
DROP FUNCTION IF EXISTS fn_horario_valida_libre_acceso() CASCADE;
DROP FUNCTION IF EXISTS fn_parada_valida_via_operativa() CASCADE;
DROP FUNCTION IF EXISTS fn_via_cierre_valida_paradas() CASCADE;

DROP FUNCTION IF EXISTS registrar_verificacion_credencial(text, text, uuid, text);
DROP TABLE IF EXISTS intento_verificacion_credencial;
DROP FUNCTION IF EXISTS reporte_experiencias_vigentes(date, date, text);
DROP FUNCTION IF EXISTS reporte_evaluaciones_seguridad(date, date, text);
DROP FUNCTION IF EXISTS reporte_paradas_operativas(text, text);
DROP FUNCTION IF EXISTS reporte_comercios_aliados(date, text);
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
DROP PROCEDURE IF EXISTS cerrar_recorrido_guiado(text, timestamp, text, uuid);
DROP PROCEDURE IF EXISTS marcar_hito_recorrido(text, timestamp, integer, text);
DROP FUNCTION IF EXISTS iniciar_recorrido_guiado(text, text, text, text, text);
DROP FUNCTION IF EXISTS validar_operador_recorrido(text);
DROP TABLE IF EXISTS recorrido_hito;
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
DROP TABLE IF EXISTS parada_equipamiento;
DROP TABLE IF EXISTS parada_cercana_hito CASCADE;
DROP TABLE IF EXISTS parada_equipamiento CASCADE;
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

COMMIT;
