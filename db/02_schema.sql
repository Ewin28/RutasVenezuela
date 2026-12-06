-- ============================================================================
-- RutasVenezuela · 02_schema.sql
-- Esquema: territorio (Estado, Municipio, Parroquia), patrimonio (Categoría,
-- Hito, Hito_Categoría, Hito_Horario, Evento, Punto_Anclaje) y movilidad
-- (Vía, Vía_Modo_Permitido, Parada, Parada_Cercana_Hito).
--
-- Los nombres de tablas, columnas y claves siguen el modelo relacional del
-- documento "Restricciones del ERE y Modelo Relacional" (v7). Cada CHECK y
-- trigger cita el identificador que implementa.
--
-- Incluye territorio (T01–T03), movilidad, actores y rutas (T04–T08).
-- Incluye también Comercial, Monitoreo y Comunidad.
--
-- Autoría de la traducción (según el documento de la Primera Entrega):
--   Edwin Li     — Territorio y patrimonio (T01–T03, M01–M09) y rutas y movilidad
--                  (T04–T08, M10–M21): estado, municipio, parroquia, categoría,
--                  hito y sus hijos, evento, punto_anclaje, ruta y sus hijos,
--                  dinámica_preferencia_transporte, vía, via_modo_permitido,
--                  parada y parada_cercana_hito.
--   Axel Apiscope — Actores (T09–T11, T19, M34, M36–M37) y comercial, monitoreo y
--                  comunidad (T12–T18, M22–M33, M35, M38–M46): usuario, comercio,
--                  guía e institución, experiencia, credencial, incidencia,
--                  evaluación, recorrido y visita.
-- La corrección del ERE de la profesora se aplicó después: ver los comentarios de
-- `parada_equipamiento`, `punto_anclaje` y `via`.
-- ============================================================================

SET client_encoding = 'UTF8';

-- ---------------------------------------------------------------------------
-- Territorio
-- T01 (todo estado tiene al menos un municipio) y T02 (todo municipio tiene al
-- menos una parroquia) son participaciones (1,n): se verifican sobre los datos en
-- db:check, no con triggers, porque el CRUD crea el padre antes que sus hijos.
-- ---------------------------------------------------------------------------

CREATE TABLE estado (
  nombre_estado varchar(60) NOT NULL,
  CONSTRAINT pk_estado PRIMARY KEY (nombre_estado),
  CONSTRAINT ck_estado_nombre CHECK (btrim(nombre_estado) <> '')
);

CREATE TABLE municipio (
  nombre_municipio varchar(60) NOT NULL,
  nombre_estado    varchar(60) NOT NULL,
  CONSTRAINT pk_municipio PRIMARY KEY (nombre_municipio, nombre_estado),
  CONSTRAINT fk_municipio_estado
    FOREIGN KEY (nombre_estado) REFERENCES estado (nombre_estado)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_municipio_nombre CHECK (btrim(nombre_municipio) <> '')
);

CREATE TABLE parroquia (
  nombre_parroquia varchar(60) NOT NULL,
  nombre_municipio varchar(60) NOT NULL,
  nombre_estado    varchar(60) NOT NULL,
  CONSTRAINT pk_parroquia PRIMARY KEY (nombre_parroquia, nombre_municipio, nombre_estado),
  CONSTRAINT fk_parroquia_municipio
    FOREIGN KEY (nombre_municipio, nombre_estado)
    REFERENCES municipio (nombre_municipio, nombre_estado)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_parroquia_nombre CHECK (btrim(nombre_parroquia) <> '')
);

-- ---------------------------------------------------------------------------
-- Patrimonio
-- ---------------------------------------------------------------------------

CREATE TABLE categoria (
  nombre_categoria varchar(40) NOT NULL,
  descripcion      text,
  CONSTRAINT pk_categoria PRIMARY KEY (nombre_categoria),
  CONSTRAINT ck_categoria_nombre CHECK (btrim(nombre_categoria) <> '')
);

CREATE TABLE hito (
  nombre_hito      varchar(80)   NOT NULL,
  nombre_parroquia varchar(60)   NOT NULL,
  nombre_municipio varchar(60)   NOT NULL,
  nombre_estado    varchar(60)   NOT NULL,
  estado_operativo varchar(40)   NOT NULL DEFAULT 'disponible',
  libre_acceso     boolean       NOT NULL DEFAULT true,
  latitud          numeric(9, 6) NOT NULL,
  longitud         numeric(9, 6) NOT NULL,
  elevacion        numeric(8, 2),
  -- R06: promedio de las evaluaciones del hito, mantenido por trigger.
  calificacion_promedio numeric(3, 2)
    CONSTRAINT ck_hito_calificacion_promedio
    CHECK (calificacion_promedio IS NULL OR calificacion_promedio BETWEEN 1 AND 5),
  CONSTRAINT pk_hito
    PRIMARY KEY (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado),
  CONSTRAINT fk_hito_parroquia
    FOREIGN KEY (nombre_parroquia, nombre_municipio, nombre_estado)
    REFERENCES parroquia (nombre_parroquia, nombre_municipio, nombre_estado)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  -- M01 / R01: rangos geográficos válidos.
  CONSTRAINT ck_hito_latitud  CHECK (latitud BETWEEN -90 AND 90),
  CONSTRAINT ck_hito_longitud CHECK (longitud BETWEEN -180 AND 180),
  -- M02 / R02: estados operativos válidos.
  CONSTRAINT ck_hito_estado_operativo CHECK (
    estado_operativo IN (
      'disponible',
      'en restauración',
      'clausurado temporalmente',
      'cerrado permanentemente'
    )
  )
);

CREATE INDEX ix_hito_parroquia
  ON hito (nombre_parroquia, nombre_municipio, nombre_estado);

CREATE TABLE hito_categoria (
  nombre_hito      varchar(80) NOT NULL,
  nombre_parroquia varchar(60) NOT NULL,
  nombre_municipio varchar(60) NOT NULL,
  nombre_estado    varchar(60) NOT NULL,
  nombre_categoria varchar(40) NOT NULL,
  CONSTRAINT pk_hito_categoria
    PRIMARY KEY (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado, nombre_categoria),
  CONSTRAINT fk_hito_categoria_hito
    FOREIGN KEY (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
    REFERENCES hito (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_hito_categoria_categoria
    FOREIGN KEY (nombre_categoria) REFERENCES categoria (nombre_categoria)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE INDEX ix_hito_categoria_categoria ON hito_categoria (nombre_categoria);

CREATE TABLE hito_horario (
  nombre_hito      varchar(80) NOT NULL,
  nombre_parroquia varchar(60) NOT NULL,
  nombre_municipio varchar(60) NOT NULL,
  nombre_estado    varchar(60) NOT NULL,
  dia              varchar(10) NOT NULL,
  apertura         time        NOT NULL,
  cierre           time        NOT NULL,
  -- M05: como mucho un horario por día para cada hito.
  CONSTRAINT pk_hito_horario
    PRIMARY KEY (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado, dia),
  CONSTRAINT fk_hito_horario_hito
    FOREIGN KEY (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
    REFERENCES hito (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
    ON UPDATE CASCADE ON DELETE CASCADE,
  -- M04 / R04: día válido y apertura anterior al cierre.
  CONSTRAINT ck_hito_horario_dia CHECK (
    dia IN ('lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo')
  ),
  CONSTRAINT ck_hito_horario_rango CHECK (apertura < cierre)
);

CREATE TABLE evento (
  nombre_evento    varchar(100) NOT NULL,
  nombre_hito      varchar(80)  NOT NULL,
  nombre_parroquia varchar(60)  NOT NULL,
  nombre_municipio varchar(60)  NOT NULL,
  nombre_estado    varchar(60)  NOT NULL,
  fecha_inicio     date         NOT NULL,
  fecha_fin        date         NOT NULL,
  descripcion      text,
  CONSTRAINT pk_evento
    PRIMARY KEY (nombre_evento, nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado),
  CONSTRAINT fk_evento_hito
    FOREIGN KEY (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
    REFERENCES hito (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
    ON UPDATE CASCADE ON DELETE CASCADE,
  -- M07 / R07: la fecha de fin no es anterior a la de inicio.
  CONSTRAINT ck_evento_fechas CHECK (fecha_fin >= fecha_inicio)
);

CREATE INDEX ix_evento_hito
  ON evento (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado);

-- ---------------------------------------------------------------------------
-- Patrimonio — punto de anclaje
-- ---------------------------------------------------------------------------

-- Corrección del ERE: el punto de anclaje es una entidad fuerte. Tiene código propio,
-- así que su clave es ese código y no la clave del hito más una clave parcial. El hito
-- sigue siendo obligatorio y la relación se mantiene por clave foránea.
CREATE TABLE punto_anclaje (
  codigo           varchar(40)   NOT NULL,
  nombre_hito      varchar(80)   NOT NULL,
  nombre_parroquia varchar(60)   NOT NULL,
  nombre_municipio varchar(60)   NOT NULL,
  nombre_estado    varchar(60)   NOT NULL,
  id_recurso_3d    varchar(120)  NOT NULL,
  escala           numeric(8, 3) NOT NULL,
  radio_activacion numeric(8, 2) NOT NULL,
  latitud          numeric(9, 6) NOT NULL,
  longitud         numeric(9, 6) NOT NULL,
  altitud          numeric(8, 2) NOT NULL,
  azimut           numeric(6, 2) NOT NULL,
  inclinacion      numeric(6, 2) NOT NULL,
  rotacion         numeric(6, 2) NOT NULL,
  CONSTRAINT pk_punto_anclaje
    PRIMARY KEY (codigo),
  CONSTRAINT fk_punto_anclaje_hito
    FOREIGN KEY (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
    REFERENCES hito (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
    ON UPDATE CASCADE ON DELETE CASCADE,
  -- R01 / M01: coordenadas válidas, también en los puntos de anclaje.
  CONSTRAINT ck_punto_anclaje_latitud  CHECK (latitud BETWEEN -90 AND 90),
  CONSTRAINT ck_punto_anclaje_longitud CHECK (longitud BETWEEN -180 AND 180),
  -- R09 / M09: parámetros del recurso 3D.
  CONSTRAINT ck_punto_anclaje_escala
    CHECK (escala > 0),
  CONSTRAINT ck_punto_anclaje_radio_activacion
    CHECK (radio_activacion > 0),
  CONSTRAINT ck_punto_anclaje_azimut
    CHECK (azimut >= 0 AND azimut < 360),
  CONSTRAINT ck_punto_anclaje_inclinacion
    CHECK (inclinacion BETWEEN -90 AND 90),
  CONSTRAINT ck_punto_anclaje_rotacion
    CHECK (rotacion >= 0 AND rotacion < 360)
);

-- ---------------------------------------------------------------------------
-- Movilidad — vía, modos permitidos y paradas
-- ---------------------------------------------------------------------------

-- El identificador de una vía es `codigo`, un código interno del tramo. El enunciado
-- solo define un código oficial para las paradas de transporte ("código oficial de
-- terminal"), no para las vías; por eso aquí es interno y no se presenta como oficial.
-- Es la clave que referencian `parada`, `incidencia`, `ruta_via` y
-- `via_modo_permitido`, de modo que quitarlo obligaría a rehacer esas cuatro
-- relaciones. La corrección del ERE sobre este punto queda anotada para consultar
-- con la profesora: si ella prefiere una clave natural, hay que migrar las cuatro.
CREATE TABLE via (
  codigo            varchar(20)  NOT NULL,
  nombre            varchar(80)  NOT NULL,
  tipo              varchar(20)  NOT NULL,
  condicion_terreno varchar(40)  NOT NULL,
  desnivel          numeric(7, 2),
  estado            varchar(40)  NOT NULL,
  CONSTRAINT pk_via PRIMARY KEY (codigo),
  CONSTRAINT ck_via_nombre CHECK (btrim(nombre) <> ''),
  -- R20 / M20: dominios fijos del tipo y del estado de una vía.
  -- R20 escribe "caminera"; M20 escribe "caminería". Se usa la forma del
  -- catálogo del ERE y el detalle queda anotado para la corrección.
  CONSTRAINT ck_via_tipo CHECK (
    tipo IN ('calle', 'avenida', 'bulevar', 'caminera', 'sendero', 'puente', 'escalinata')
  ),
  CONSTRAINT ck_via_estado CHECK (
    estado IN ('operativa', 'cierre parcial', 'cierre total por mantenimiento')
  )
);

CREATE TABLE via_modo_permitido (
  codigo_via varchar(20) NOT NULL,
  modo       varchar(30) NOT NULL,
  CONSTRAINT pk_via_modo_permitido PRIMARY KEY (codigo_via, modo),
  CONSTRAINT fk_via_modo_permitido_via
    FOREIGN KEY (codigo_via) REFERENCES via (codigo)
    ON UPDATE CASCADE ON DELETE CASCADE,
  -- R20 / M20: modos de transporte permitidos en una vía.
  CONSTRAINT ck_via_modo_permitido_modo CHECK (
    modo IN ('a pie', 'bicicleta', 'transporte público', 'vehículo adaptado', 'vehículo particular')
  )
);

CREATE INDEX ix_via_modo_permitido_modo ON via_modo_permitido (modo);

CREATE TABLE parada (
  codigo_oficial      varchar(30)   NOT NULL,
  nombre              varchar(80)   NOT NULL,
  modalidad           varchar(40)   NOT NULL,
  tarifa              numeric(10, 2) NOT NULL,
  nivel_accesibilidad smallint      NOT NULL,
  estado_operativo    varchar(30)   NOT NULL,
  frecuencia_min      integer       NOT NULL,
  aforo_max           integer       NOT NULL,
  apertura            time          NOT NULL,
  cierre              time          NOT NULL,
  latitud             numeric(9, 6) NOT NULL,
  longitud            numeric(9, 6) NOT NULL,
  elevacion           numeric(8, 2),
  codigo_via          varchar(20)   NOT NULL,
  CONSTRAINT pk_parada PRIMARY KEY (codigo_oficial),
  CONSTRAINT fk_parada_via
    FOREIGN KEY (codigo_via) REFERENCES via (codigo)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_parada_nombre CHECK (btrim(nombre) <> ''),
  -- R16 / M16: modalidades de transporte válidas.
  CONSTRAINT ck_parada_modalidad CHECK (
    modalidad IN (
      'metro',
      'autobús urbano',
      'embarcadero lacustre',
      'embarcadero costero',
      'transporte por cable'
    )
  ),
  -- R17 / M17: estados operativos válidos de una parada.
  CONSTRAINT ck_parada_estado CHECK (
    estado_operativo IN ('activa', 'en mantenimiento', 'fuera de servicio')
  ),
  -- R18 / M18: tarifa, frecuencia, aforo y horario.
  CONSTRAINT ck_parada_tarifa       CHECK (tarifa >= 0),
  CONSTRAINT ck_parada_frecuencia   CHECK (frecuencia_min > 0),
  CONSTRAINT ck_parada_aforo        CHECK (aforo_max > 0),
  CONSTRAINT ck_parada_horario      CHECK (apertura < cierre),
  -- R01 / M01: coordenadas válidas.
  CONSTRAINT ck_parada_latitud      CHECK (latitud BETWEEN -90 AND 90),
  CONSTRAINT ck_parada_longitud     CHECK (longitud BETWEEN -180 AND 180)
);

-- Corrección del ERE: el equipamiento de la parada es un atributo multivaluado con
-- dominio cerrado, no un conjunto de columnas booleanas. El enunciado enumera techo o
-- marquesina, iluminación nocturna, punto de venta o taquilla, vigilancia, estacionamientos
-- de transferencia y módulos para bicicletas.
CREATE TABLE parada_equipamiento (
  codigo_oficial varchar(30) NOT NULL
    REFERENCES parada (codigo_oficial) ON UPDATE CASCADE ON DELETE CASCADE,
  equipamiento   varchar(20) NOT NULL,
  CONSTRAINT pk_parada_equipamiento PRIMARY KEY (codigo_oficial, equipamiento),
  CONSTRAINT ck_parada_equipamiento CHECK (
    equipamiento IN (
      'techo',
      'iluminacion',
      'taquilla',
      'vigilancia',
      'estacionamiento',
      'bicicletas'
    )
  )
);

CREATE INDEX ix_parada_via ON parada (codigo_via);

CREATE TABLE parada_cercana_hito (
  codigo_oficial   varchar(30) NOT NULL,
  nombre_hito      varchar(80) NOT NULL,
  nombre_parroquia varchar(60) NOT NULL,
  nombre_municipio varchar(60) NOT NULL,
  nombre_estado    varchar(60) NOT NULL,
  CONSTRAINT pk_parada_cercana_hito
    PRIMARY KEY (codigo_oficial, nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado),
  CONSTRAINT fk_parada_cercana_hito_parada
    FOREIGN KEY (codigo_oficial) REFERENCES parada (codigo_oficial)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_parada_cercana_hito_hito
    FOREIGN KEY (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
    REFERENCES hito (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
    ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE INDEX ix_parada_cercana_hito_hito
  ON parada_cercana_hito (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado);

-- ---------------------------------------------------------------------------
-- R19 / M19: una parada no está activa si su vía tiene cierre total por
-- mantenimiento. Se controla en las dos direcciones.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION fn_parada_valida_via_operativa()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_estado varchar(40);
BEGIN
  IF NEW.estado_operativo <> 'activa' THEN
    RETURN NEW;
  END IF;

  SELECT v.estado INTO v_estado
    FROM via v
   WHERE v.codigo = NEW.codigo_via;

  IF v_estado = 'cierre total por mantenimiento' THEN
    RAISE EXCEPTION 'R19/M19: una parada activa no puede estar en una vía con cierre total por mantenimiento'
      USING ERRCODE = '23514',
            CONSTRAINT = 'ck_parada_via_cerrada',
            DETAIL = format('Parada "%s" sobre la vía "%s".', NEW.codigo_oficial, NEW.codigo_via);
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_parada_valida_via_operativa
  BEFORE INSERT OR UPDATE ON parada
  FOR EACH ROW
  EXECUTE FUNCTION fn_parada_valida_via_operativa();

CREATE OR REPLACE FUNCTION fn_via_cierre_valida_paradas()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_paradas integer;
BEGIN
  IF NEW.estado = 'cierre total por mantenimiento'
     AND OLD.estado IS DISTINCT FROM 'cierre total por mantenimiento' THEN
    SELECT count(*) INTO v_paradas
      FROM parada p
     WHERE p.codigo_via = NEW.codigo
       AND p.estado_operativo = 'activa';

    IF v_paradas > 0 THEN
      RAISE EXCEPTION 'R19/M19: no se puede cerrar por mantenimiento una vía con paradas activas'
        USING ERRCODE = '23514',
              CONSTRAINT = 'ck_via_cierre_con_paradas',
              DETAIL = format('Vía "%s" con %s parada(s) activa(s).', NEW.codigo, v_paradas);
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_via_cierre_valida_paradas
  BEFORE UPDATE OF estado ON via
  FOR EACH ROW
  EXECUTE FUNCTION fn_via_cierre_valida_paradas();

-- ---------------------------------------------------------------------------
-- M03 / R03: un hito es de libre acceso si y solo si no tiene horarios.
--
-- Se implementa con tres piezas:
--   1. Al insertar o modificar un horario, el hito no puede ser de libre acceso.
--   2. Al modificar un hito, el valor de libre_acceso debe coincidir con la
--      existencia de horarios. Es un constraint trigger diferido para permitir
--      crear el hito y sus horarios dentro de la misma transacción.
--   3. Al borrar el último horario, el hito vuelve a ser de libre acceso.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION fn_horario_valida_libre_acceso()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_libre boolean;
BEGIN
  SELECT h.libre_acceso INTO v_libre
    FROM hito h
   WHERE (h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado)
       = (NEW.nombre_hito, NEW.nombre_parroquia, NEW.nombre_municipio, NEW.nombre_estado);

  IF v_libre IS TRUE THEN
    RAISE EXCEPTION 'M03/R03: un hito de libre acceso no puede tener horarios'
      USING ERRCODE = '23514',
            CONSTRAINT = 'ck_hito_libre_acceso_horarios',
            DETAIL = format('Hito "%s": poné libre_acceso = false antes de agregar horarios.', NEW.nombre_hito);
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_horario_valida_libre_acceso
  BEFORE INSERT OR UPDATE ON hito_horario
  FOR EACH ROW
  EXECUTE FUNCTION fn_horario_valida_libre_acceso();

CREATE OR REPLACE FUNCTION fn_hito_valida_libre_acceso()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_horarios integer;
BEGIN
  SELECT count(*) INTO v_horarios
    FROM hito_horario hh
   WHERE (hh.nombre_hito, hh.nombre_parroquia, hh.nombre_municipio, hh.nombre_estado)
       = (NEW.nombre_hito, NEW.nombre_parroquia, NEW.nombre_municipio, NEW.nombre_estado);

  IF NEW.libre_acceso AND v_horarios > 0 THEN
    RAISE EXCEPTION 'M03/R03: un hito con horarios no puede ser de libre acceso'
      USING ERRCODE = '23514',
            CONSTRAINT = 'ck_hito_libre_acceso_horarios',
            DETAIL = format('Hito "%s" tiene %s horario(s).', NEW.nombre_hito, v_horarios);
  END IF;

  IF NOT NEW.libre_acceso AND v_horarios = 0 THEN
    RAISE EXCEPTION 'M03/R03: un hito sin horarios debe ser de libre acceso'
      USING ERRCODE = '23514',
            CONSTRAINT = 'ck_hito_libre_acceso_horarios',
            DETAIL = format('Hito "%s" no tiene horarios: poné libre_acceso = true.', NEW.nombre_hito);
  END IF;

  RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER trg_hito_valida_libre_acceso
  AFTER INSERT OR UPDATE ON hito
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW
  EXECUTE FUNCTION fn_hito_valida_libre_acceso();

CREATE OR REPLACE FUNCTION fn_horario_borrado_actualiza_hito()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_restantes integer;
BEGIN
  SELECT count(*) INTO v_restantes
    FROM hito_horario hh
   WHERE (hh.nombre_hito, hh.nombre_parroquia, hh.nombre_municipio, hh.nombre_estado)
       = (OLD.nombre_hito, OLD.nombre_parroquia, OLD.nombre_municipio, OLD.nombre_estado);

  IF v_restantes = 0 THEN
    UPDATE hito
       SET libre_acceso = true
     WHERE (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
         = (OLD.nombre_hito, OLD.nombre_parroquia, OLD.nombre_municipio, OLD.nombre_estado);
  END IF;

  RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER trg_horario_borrado_actualiza_hito
  AFTER DELETE ON hito_horario
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW
  EXECUTE FUNCTION fn_horario_borrado_actualiza_hito();

-- ---------------------------------------------------------------------------
-- M08 / R08: no se programan eventos en un hito cerrado permanentemente.
-- Se controla en las dos direcciones: al crear o mover un evento y al cerrar
-- un hito que ya tiene eventos.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION fn_evento_valida_hito_operativo()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_estado varchar(40);
BEGIN
  SELECT h.estado_operativo INTO v_estado
    FROM hito h
   WHERE (h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado)
       = (NEW.nombre_hito, NEW.nombre_parroquia, NEW.nombre_municipio, NEW.nombre_estado);

  IF v_estado = 'cerrado permanentemente' THEN
    RAISE EXCEPTION 'M08/R08: no se programa un evento en un hito cerrado permanentemente'
      USING ERRCODE = '23514',
            CONSTRAINT = 'ck_evento_hito_abierto',
            DETAIL = format('Hito "%s" está cerrado permanentemente.', NEW.nombre_hito);
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_evento_valida_hito_operativo
  BEFORE INSERT OR UPDATE ON evento
  FOR EACH ROW
  EXECUTE FUNCTION fn_evento_valida_hito_operativo();

CREATE OR REPLACE FUNCTION fn_hito_cierre_valida_eventos()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_eventos integer;
BEGIN
  IF NEW.estado_operativo = 'cerrado permanentemente'
     AND OLD.estado_operativo <> 'cerrado permanentemente' THEN
    SELECT count(*) INTO v_eventos
      FROM evento e
     WHERE (e.nombre_hito, e.nombre_parroquia, e.nombre_municipio, e.nombre_estado)
         = (NEW.nombre_hito, NEW.nombre_parroquia, NEW.nombre_municipio, NEW.nombre_estado);

    IF v_eventos > 0 THEN
      RAISE EXCEPTION 'M08/R08: no se puede cerrar permanentemente un hito con eventos programados'
        USING ERRCODE = '23514',
              CONSTRAINT = 'ck_hito_cierre_con_eventos',
              DETAIL = format('Hito "%s" tiene %s evento(s) programado(s).', NEW.nombre_hito, v_eventos);
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_hito_cierre_valida_eventos
  BEFORE UPDATE OF estado_operativo ON hito
  FOR EACH ROW
  EXECUTE FUNCTION fn_hito_cierre_valida_eventos();

-- ---------------------------------------------------------------------------
-- Actores — visitantes, guías, comercios, instituciones y sus cuentas
-- ---------------------------------------------------------------------------

CREATE TABLE visitante (
  tipo_documento      text        NOT NULL DEFAULT 'CEDULA',
  nro_documento       varchar(30) NOT NULL,
  documento_ref       varchar(32) GENERATED ALWAYS AS (
    CASE WHEN tipo_documento = 'PASAPORTE' THEN 'P-' || nro_documento ELSE nro_documento END
  ) STORED UNIQUE,
  nombres             varchar(80) NOT NULL,
  apellidos           varchar(80) NOT NULL,
  pais_origen         varchar(60) NOT NULL,
  idioma_nativo       varchar(40) NOT NULL,
  telefono_emergencia varchar(30) NOT NULL,
  grupo_sanguineo     varchar(3)  NOT NULL,
  CONSTRAINT pk_visitante PRIMARY KEY (tipo_documento, nro_documento),
  CONSTRAINT ck_visitante_tipo_documento CHECK (tipo_documento IN ('CEDULA', 'PASAPORTE')),
  CONSTRAINT ck_visitante_documento CHECK (btrim(nro_documento) <> '' AND nro_documento = btrim(nro_documento)
     AND (tipo_documento <> 'CEDULA' OR upper(left(nro_documento, 2)) <> 'P-')),
  CONSTRAINT ck_visitante_nombres CHECK (btrim(nombres) <> '' AND btrim(apellidos) <> ''),
  -- M46 / R46: grupo sanguíneo dentro del dominio.
  CONSTRAINT ck_visitante_grupo_sanguineo CHECK (
    grupo_sanguineo IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')
  )
);

CREATE TABLE visitante_accesibilidad (
  nro_documento varchar(32) NOT NULL,
  necesidad     varchar(60) NOT NULL,
  CONSTRAINT pk_visitante_accesibilidad PRIMARY KEY (nro_documento, necesidad),
  CONSTRAINT fk_visitante_accesibilidad_visitante
    FOREIGN KEY (nro_documento) REFERENCES visitante (documento_ref)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT ck_visitante_accesibilidad_necesidad CHECK (btrim(necesidad) <> '')
);

CREATE TABLE guia (
  id_guia           varchar(20)   NOT NULL,
  rtn               varchar(20)   NOT NULL,
  licencia          varchar(30)   NOT NULL,
  acreditacion      varchar(120)  NOT NULL,
  tarifa_hora       numeric(10, 2) NOT NULL,
  anios_trayectoria integer       NOT NULL,
  zona_asignada     varchar(80)   NOT NULL,
  CONSTRAINT pk_guia PRIMARY KEY (id_guia),
  -- T19: la clave alternativa (rtn, licencia) no se repite.
  CONSTRAINT ak_guia_rtn_licencia UNIQUE (rtn, licencia),
  CONSTRAINT ck_guia_nombre CHECK (btrim(id_guia) <> ''),
  -- M46 / R46: tarifa y trayectoria no negativas.
  CONSTRAINT ck_guia_tarifa_hora CHECK (tarifa_hora >= 0),
  CONSTRAINT ck_guia_anios_trayectoria CHECK (anios_trayectoria >= 0)
);

CREATE TABLE guia_especialidad (
  id_guia      varchar(20) NOT NULL,
  especialidad varchar(60) NOT NULL,
  CONSTRAINT pk_guia_especialidad PRIMARY KEY (id_guia, especialidad),
  CONSTRAINT fk_guia_especialidad_guia
    FOREIGN KEY (id_guia) REFERENCES guia (id_guia)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT ck_guia_especialidad_nombre CHECK (btrim(especialidad) <> '')
);

CREATE TABLE guia_idioma (
  id_guia varchar(20) NOT NULL,
  idioma  varchar(40) NOT NULL,
  CONSTRAINT pk_guia_idioma PRIMARY KEY (id_guia, idioma),
  CONSTRAINT fk_guia_idioma_guia
    FOREIGN KEY (id_guia) REFERENCES guia (id_guia)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT ck_guia_idioma_nombre CHECK (btrim(idioma) <> '')
);

CREATE TABLE comercio (
  rif                 varchar(20)  NOT NULL,
  razon_social        varchar(120) NOT NULL,
  categoria_comercial varchar(40)  NOT NULL,
  aforo               integer      NOT NULL,
  permiso_sanitario   varchar(60),
  cuenta_bancaria     varchar(40)  NOT NULL,
  horario             varchar(120) NOT NULL,
  CONSTRAINT pk_comercio PRIMARY KEY (rif),
  CONSTRAINT ck_comercio_razon_social CHECK (btrim(razon_social) <> ''),
  -- M46 / R46: el aforo del comercio es mayor que 0.
  CONSTRAINT ck_comercio_aforo CHECK (aforo > 0)
);

CREATE TABLE institucion (
  rif                 varchar(20)  NOT NULL,
  denominacion        varchar(120) NOT NULL,
  nivel_territorial   varchar(20)  NOT NULL,
  funcionario_enlace  varchar(120) NOT NULL,
  decreto_adscripcion varchar(60)  NOT NULL,
  CONSTRAINT pk_institucion PRIMARY KEY (rif),
  CONSTRAINT ck_institucion_denominacion CHECK (btrim(denominacion) <> ''),
  -- M46 / R46: nivel territorial dentro del dominio.
  CONSTRAINT ck_institucion_nivel_territorial CHECK (
    nivel_territorial IN ('nacional', 'estadal', 'municipal', 'parroquial')
  )
);

CREATE TABLE validador (
  id_validador varchar(20) NOT NULL,
  tipo         varchar(20) NOT NULL,
  rif_comercio varchar(20),
  id_guia      varchar(20),
  CONSTRAINT pk_validador PRIMARY KEY (id_validador),
  CONSTRAINT fk_validador_comercio
    FOREIGN KEY (rif_comercio) REFERENCES comercio (rif)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_validador_guia
    FOREIGN KEY (id_guia) REFERENCES guia (id_guia)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  -- T11: cada validador es exactamente un comercio o exactamente un guía.
  CONSTRAINT ck_validador_tipo_actor CHECK (
    (tipo = 'COMERCIO' AND rif_comercio IS NOT NULL AND id_guia IS NULL)
    OR (tipo = 'GUIA' AND id_guia IS NOT NULL AND rif_comercio IS NULL)
  ),
  -- T11: ninguno de los dos actores se repite como validador.
  CONSTRAINT ak_validador_comercio UNIQUE (rif_comercio),
  CONSTRAINT ak_validador_guia UNIQUE (id_guia)
);

CREATE TABLE usuario (
  id_usuario      varchar(30)  NOT NULL,
  contrasena      varchar(255) NOT NULL,
  tipo            varchar(20)  NOT NULL,
  rif_comercio    varchar(20),
  id_guia         varchar(20),
  nro_documento   varchar(32),
  rif_institucion varchar(20),
  CONSTRAINT pk_usuario PRIMARY KEY (id_usuario),
  CONSTRAINT fk_usuario_comercio
    FOREIGN KEY (rif_comercio) REFERENCES comercio (rif)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_usuario_guia
    FOREIGN KEY (id_guia) REFERENCES guia (id_guia)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_usuario_visitante
    FOREIGN KEY (nro_documento) REFERENCES visitante (documento_ref)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_usuario_institucion
    FOREIGN KEY (rif_institucion) REFERENCES institucion (rif)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  -- T09: cada usuario corresponde exactamente a un actor, según su tipo.
  CONSTRAINT ck_usuario_tipo_actor CHECK (
    (tipo = 'COMERCIO'
      AND rif_comercio IS NOT NULL
      AND id_guia IS NULL
      AND nro_documento IS NULL
      AND rif_institucion IS NULL)
    OR (tipo = 'GUIA'
      AND id_guia IS NOT NULL
      AND rif_comercio IS NULL
      AND nro_documento IS NULL
      AND rif_institucion IS NULL)
    OR (tipo = 'VISITANTE'
      AND nro_documento IS NOT NULL
      AND rif_comercio IS NULL
      AND id_guia IS NULL
      AND rif_institucion IS NULL)
    OR (tipo = 'INSTITUCION'
      AND rif_institucion IS NOT NULL
      AND rif_comercio IS NULL
      AND id_guia IS NULL
      AND nro_documento IS NULL)
  ),
  -- T10: un actor no tiene dos cuentas de usuario.
  CONSTRAINT ak_usuario_comercio UNIQUE (rif_comercio),
  CONSTRAINT ak_usuario_guia UNIQUE (id_guia),
  CONSTRAINT ak_usuario_visitante UNIQUE (nro_documento),
  CONSTRAINT ak_usuario_institucion UNIQUE (rif_institucion)
);

CREATE INDEX ix_usuario_tipo ON usuario (tipo);

-- Rutas e itinerarios (T04). Mantenido por el módulo de Axel.
-- El discriminador representa la especialización total y disjunta (T06).
CREATE TABLE ruta (
  nombre_ruta varchar(80) NOT NULL CHECK (btrim(nombre_ruta) <> ''),
  municipio_ruta varchar(60) NOT NULL,
  estado_ruta varchar(60) NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('Fija', 'Dinámica')),
  -- M12: la duración estimada de una ruta es positiva.
  duracion_estimada integer NOT NULL CHECK (duracion_estimada > 0),
  mejor_horario_inicio time NOT NULL CHECK (mejor_horario_inicio < TIME '24:00'),
  -- M13: los niveles de dificultad son baja, media y alta.
  nivel_dificultad text NOT NULL CHECK (nivel_dificultad IN ('Baja', 'Media', 'Alta')),
  nro_documento varchar(32) REFERENCES visitante (documento_ref) ON UPDATE CASCADE ON DELETE RESTRICT,
  PRIMARY KEY (nombre_ruta, municipio_ruta, estado_ruta),
  FOREIGN KEY (municipio_ruta, estado_ruta) REFERENCES municipio
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_ruta_creador CHECK ((tipo = 'Dinámica') = (nro_documento IS NOT NULL))
);

CREATE TABLE ruta_categoria (
  nombre_ruta varchar(80) NOT NULL,
  municipio_ruta varchar(60) NOT NULL,
  estado_ruta varchar(60) NOT NULL,
  nombre_categoria varchar(40) REFERENCES categoria ON UPDATE CASCADE ON DELETE RESTRICT,
  PRIMARY KEY (nombre_ruta, municipio_ruta, estado_ruta, nombre_categoria),
  FOREIGN KEY (nombre_ruta, municipio_ruta, estado_ruta) REFERENCES ruta
    ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE ruta_guia (
  nombre_ruta varchar(80) NOT NULL,
  municipio_ruta varchar(60) NOT NULL,
  estado_ruta varchar(60) NOT NULL,
  id_guia varchar(20) REFERENCES guia ON UPDATE CASCADE ON DELETE RESTRICT,
  PRIMARY KEY (nombre_ruta, municipio_ruta, estado_ruta, id_guia),
  FOREIGN KEY (nombre_ruta, municipio_ruta, estado_ruta) REFERENCES ruta
    ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE ruta_via (
  nombre_ruta varchar(80) NOT NULL,
  municipio_ruta varchar(60) NOT NULL,
  estado_ruta varchar(60) NOT NULL,
  codigo_via varchar(20) REFERENCES via ON UPDATE CASCADE ON DELETE RESTRICT,
  PRIMARY KEY (nombre_ruta, municipio_ruta, estado_ruta, codigo_via),
  FOREIGN KEY (nombre_ruta, municipio_ruta, estado_ruta) REFERENCES ruta
    ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE dinamica_preferencia_transporte (
  nombre_ruta varchar(80) NOT NULL,
  municipio_ruta varchar(60) NOT NULL,
  estado_ruta varchar(60) NOT NULL,
  modo varchar(30) CHECK (modo IN (
    'a pie', 'bicicleta', 'transporte público', 'vehículo adaptado', 'vehículo particular'
  )),
  PRIMARY KEY (nombre_ruta, municipio_ruta, estado_ruta, modo),
  FOREIGN KEY (nombre_ruta, municipio_ruta, estado_ruta) REFERENCES ruta
    ON UPDATE CASCADE ON DELETE CASCADE
);

-- Cada posición pertenece a una ruta y apunta a exactamente un hito o una parada.
CREATE TABLE ruta_punto (
  nombre_ruta varchar(80) NOT NULL,
  municipio_ruta varchar(60) NOT NULL,
  estado_ruta varchar(60) NOT NULL,
  orden integer NOT NULL CHECK (orden > 0),
  nombre_hito varchar(80),
  nombre_parroquia varchar(60),
  nombre_municipio varchar(60),
  nombre_estado varchar(60),
  codigo_oficial varchar(30) REFERENCES parada ON UPDATE CASCADE ON DELETE RESTRICT,
  PRIMARY KEY (nombre_ruta, municipio_ruta, estado_ruta, orden),
  FOREIGN KEY (nombre_ruta, municipio_ruta, estado_ruta) REFERENCES ruta
    ON UPDATE CASCADE ON DELETE CASCADE,
  FOREIGN KEY (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
    REFERENCES hito MATCH FULL ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_ruta_punto_destino CHECK ((nombre_hito IS NULL) <> (codigo_oficial IS NULL)),
  -- T08: el mismo hito o la misma parada no puede aparecer dos veces en el itinerario.
  -- Un hito no tiene parada y una parada no tiene hito, así que los nulos no chocan.
  CONSTRAINT t08_ruta_punto_hito UNIQUE (
    nombre_ruta, municipio_ruta, estado_ruta,
    nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado
  ),
  CONSTRAINT t08_ruta_punto_parada UNIQUE (
    nombre_ruta, municipio_ruta, estado_ruta, codigo_oficial
  )
);

CREATE INDEX ix_ruta_punto_hito ON ruta_punto (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado);
CREATE INDEX ix_ruta_punto_parada ON ruta_punto (codigo_oficial);
CREATE INDEX ix_ruta_via_codigo ON ruta_via (codigo_via);
CREATE INDEX ix_ruta_categoria_nombre ON ruta_categoria (nombre_categoria);

-- Serializa cambios que puedan invalidar itinerarios en sesiones concurrentes.
-- Se toma antes de tocar filas y se libera al terminar la transacción.
CREATE FUNCTION bloquear_cambios_itinerario() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(562840, 4);
  RETURN NULL;
END;
$$;

CREATE TRIGGER bloquear_ruta BEFORE INSERT OR UPDATE OR DELETE ON ruta
  FOR EACH STATEMENT EXECUTE FUNCTION bloquear_cambios_itinerario();
CREATE TRIGGER bloquear_ruta_puntos BEFORE INSERT OR UPDATE OR DELETE ON ruta_punto
  FOR EACH STATEMENT EXECUTE FUNCTION bloquear_cambios_itinerario();
CREATE TRIGGER bloquear_ruta_vias BEFORE INSERT OR UPDATE OR DELETE ON ruta_via
  FOR EACH STATEMENT EXECUTE FUNCTION bloquear_cambios_itinerario();
CREATE TRIGGER bloquear_ruta_categorias BEFORE INSERT OR UPDATE OR DELETE ON ruta_categoria
  FOR EACH STATEMENT EXECUTE FUNCTION bloquear_cambios_itinerario();
CREATE TRIGGER bloquear_ruta_preferencias BEFORE INSERT OR UPDATE OR DELETE ON dinamica_preferencia_transporte
  FOR EACH STATEMENT EXECUTE FUNCTION bloquear_cambios_itinerario();
CREATE TRIGGER bloquear_cierre_hito_en_rutas BEFORE UPDATE OF estado_operativo ON hito
  FOR EACH STATEMENT EXECUTE FUNCTION bloquear_cambios_itinerario();
CREATE TRIGGER bloquear_cambio_via_parada_en_rutas BEFORE UPDATE OF codigo_via ON parada
  FOR EACH STATEMENT EXECUTE FUNCTION bloquear_cambios_itinerario();
CREATE TRIGGER bloquear_modo_via_en_rutas BEFORE UPDATE OR DELETE ON via_modo_permitido
  FOR EACH STATEMENT EXECUTE FUNCTION bloquear_cambios_itinerario();


-- Las reglas cruzadas comprueban el estado final de la transacción.
CREATE FUNCTION validar_ruta(p_nombre text, p_municipio text, p_estado text)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  ruta_tipo text;
  cantidad bigint;
  primer_punto ruta_punto%ROWTYPE;
  ultimo_punto ruta_punto%ROWTYPE;
BEGIN
  SELECT tipo INTO ruta_tipo FROM ruta r
    WHERE (r.nombre_ruta, r.municipio_ruta, r.estado_ruta) = (p_nombre, p_municipio, p_estado);
  IF NOT FOUND THEN RETURN; END IF;

  SELECT count(*) INTO cantidad FROM ruta_punto p
    WHERE (p.nombre_ruta, p.municipio_ruta, p.estado_ruta) = (p_nombre, p_municipio, p_estado);
  IF cantidad < 2 THEN
    RAISE EXCEPTION 'La ruta debe tener al menos dos posiciones.'
      USING ERRCODE = '23514', CONSTRAINT = 't04_ruta_min_puntos';
  END IF;

  SELECT * INTO primer_punto FROM ruta_punto p
    WHERE (p.nombre_ruta, p.municipio_ruta, p.estado_ruta, p.orden) = (p_nombre, p_municipio, p_estado, 1);
  IF NOT FOUND OR EXISTS (
    SELECT 1 FROM ruta_punto p
    WHERE (p.nombre_ruta, p.municipio_ruta, p.estado_ruta) = (p_nombre, p_municipio, p_estado)
      AND p.orden > cantidad
  ) THEN
    RAISE EXCEPTION 'Las posiciones deben comenzar en 1 y continuar sin saltos.'
      USING ERRCODE = '23514', CONSTRAINT = 'm10_ruta_orden';
  END IF;

  SELECT * INTO ultimo_punto FROM ruta_punto p
    WHERE (p.nombre_ruta, p.municipio_ruta, p.estado_ruta, p.orden) = (p_nombre, p_municipio, p_estado, cantidad);
  IF ROW(primer_punto.nombre_hito, primer_punto.nombre_parroquia, primer_punto.nombre_municipio,
         primer_punto.nombre_estado, primer_punto.codigo_oficial)
     IS NOT DISTINCT FROM
     ROW(ultimo_punto.nombre_hito, ultimo_punto.nombre_parroquia, ultimo_punto.nombre_municipio,
         ultimo_punto.nombre_estado, ultimo_punto.codigo_oficial) THEN
    RAISE EXCEPTION 'El origen y el destino deben ser lugares distintos.'
      USING ERRCODE = '23514', CONSTRAINT = 'm11_ruta_extremos';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM ruta_categoria c
    WHERE (c.nombre_ruta, c.municipio_ruta, c.estado_ruta) = (p_nombre, p_municipio, p_estado)) THEN
    RAISE EXCEPTION 'Selecciona al menos una categoría para la ruta.'
      USING ERRCODE = '23514', CONSTRAINT = 'ck_ruta_min_categoria';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM ruta_via v
    WHERE (v.nombre_ruta, v.municipio_ruta, v.estado_ruta) = (p_nombre, p_municipio, p_estado)) THEN
    RAISE EXCEPTION 'La ruta debe transitar al menos una vía.'
      USING ERRCODE = '23514', CONSTRAINT = 't05_ruta_min_via';
  END IF;

  IF EXISTS (
    SELECT 1 FROM ruta_punto p JOIN parada s USING (codigo_oficial)
    WHERE (p.nombre_ruta, p.municipio_ruta, p.estado_ruta) = (p_nombre, p_municipio, p_estado)
      AND NOT EXISTS (
        SELECT 1 FROM ruta_via v
        WHERE (v.nombre_ruta, v.municipio_ruta, v.estado_ruta, v.codigo_via) =
              (p_nombre, p_municipio, p_estado, s.codigo_via)
      )
  ) THEN
    RAISE EXCEPTION 'La ruta debe incluir la vía de cada parada del itinerario.'
      USING ERRCODE = '23514', CONSTRAINT = 'm14_ruta_via_parada';
  END IF;

  IF EXISTS (
    SELECT 1 FROM ruta_punto p JOIN hito h
      USING (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
    WHERE (p.nombre_ruta, p.municipio_ruta, p.estado_ruta) = (p_nombre, p_municipio, p_estado)
      AND h.estado_operativo = 'cerrado permanentemente'
  ) THEN
    RAISE EXCEPTION 'El itinerario incluye un hito cerrado permanentemente.'
      USING ERRCODE = '23514', CONSTRAINT = 'm15_ruta_hito_cerrado';
  END IF;

  IF ruta_tipo = 'Fija' AND EXISTS (
    SELECT 1 FROM dinamica_preferencia_transporte d
    WHERE (d.nombre_ruta, d.municipio_ruta, d.estado_ruta) = (p_nombre, p_municipio, p_estado)
  ) THEN
    RAISE EXCEPTION 'Solo las rutas dinámicas tienen preferencias de transporte.'
      USING ERRCODE = '23514', CONSTRAINT = 'ck_ruta_tipo_preferencias';
  END IF;

  IF ruta_tipo = 'Dinámica' AND EXISTS (
    SELECT 1 FROM ruta_via v
    WHERE (v.nombre_ruta, v.municipio_ruta, v.estado_ruta) = (p_nombre, p_municipio, p_estado)
      AND NOT EXISTS (
        SELECT 1 FROM via_modo_permitido m
        JOIN dinamica_preferencia_transporte d USING (modo)
        WHERE m.codigo_via = v.codigo_via
          AND (d.nombre_ruta, d.municipio_ruta, d.estado_ruta) = (p_nombre, p_municipio, p_estado)
      )
  ) THEN
    RAISE EXCEPTION 'Cada vía de la ruta dinámica debe admitir algún modo preferido.'
      USING ERRCODE = '23514', CONSTRAINT = 'm21_ruta_modo';
  END IF;
END;
$$;

CREATE FUNCTION verificar_cambio_ruta() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP <> 'DELETE' THEN
    PERFORM validar_ruta(NEW.nombre_ruta, NEW.municipio_ruta, NEW.estado_ruta);
  END IF;
  IF TG_OP = 'DELETE' OR (TG_OP = 'UPDATE' AND
    (OLD.nombre_ruta, OLD.municipio_ruta, OLD.estado_ruta) IS DISTINCT FROM
    (NEW.nombre_ruta, NEW.municipio_ruta, NEW.estado_ruta)) THEN
    PERFORM validar_ruta(OLD.nombre_ruta, OLD.municipio_ruta, OLD.estado_ruta);
  END IF;
  RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER validar_ruta_final AFTER INSERT OR UPDATE ON ruta
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION verificar_cambio_ruta();
CREATE CONSTRAINT TRIGGER validar_ruta_puntos AFTER INSERT OR UPDATE OR DELETE ON ruta_punto
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION verificar_cambio_ruta();
CREATE CONSTRAINT TRIGGER validar_ruta_vias AFTER INSERT OR UPDATE OR DELETE ON ruta_via
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION verificar_cambio_ruta();
CREATE CONSTRAINT TRIGGER validar_ruta_categorias AFTER INSERT OR UPDATE OR DELETE ON ruta_categoria
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION verificar_cambio_ruta();
CREATE CONSTRAINT TRIGGER validar_ruta_preferencias AFTER INSERT OR UPDATE OR DELETE ON dinamica_preferencia_transporte
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION verificar_cambio_ruta();

CREATE FUNCTION verificar_catalogo_en_rutas() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  afectada record;
BEGIN
  IF TG_TABLE_NAME = 'hito' THEN
    FOR afectada IN
      SELECT DISTINCT nombre_ruta, municipio_ruta, estado_ruta FROM ruta_punto
      WHERE (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado) =
            (NEW.nombre_hito, NEW.nombre_parroquia, NEW.nombre_municipio, NEW.nombre_estado)
    LOOP
      PERFORM validar_ruta(afectada.nombre_ruta, afectada.municipio_ruta, afectada.estado_ruta);
    END LOOP;
  ELSIF TG_TABLE_NAME = 'parada' THEN
    FOR afectada IN
      SELECT DISTINCT nombre_ruta, municipio_ruta, estado_ruta FROM ruta_punto
      WHERE codigo_oficial = NEW.codigo_oficial
    LOOP
      PERFORM validar_ruta(afectada.nombre_ruta, afectada.municipio_ruta, afectada.estado_ruta);
    END LOOP;
  ELSE
    FOR afectada IN
      SELECT nombre_ruta, municipio_ruta, estado_ruta FROM ruta_via
      WHERE codigo_via = OLD.codigo_via
    LOOP
      PERFORM validar_ruta(afectada.nombre_ruta, afectada.municipio_ruta, afectada.estado_ruta);
    END LOOP;
  END IF;
  RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER validar_cierre_hito_en_rutas AFTER UPDATE ON hito
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW
  WHEN (OLD.estado_operativo IS DISTINCT FROM NEW.estado_operativo)
  EXECUTE FUNCTION verificar_catalogo_en_rutas();
CREATE CONSTRAINT TRIGGER validar_cambio_via_parada_en_rutas AFTER UPDATE ON parada
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW
  WHEN (OLD.codigo_via IS DISTINCT FROM NEW.codigo_via)
  EXECUTE FUNCTION verificar_catalogo_en_rutas();
CREATE CONSTRAINT TRIGGER validar_modo_via_en_rutas AFTER UPDATE OR DELETE ON via_modo_permitido
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION verificar_catalogo_en_rutas();

CREATE PROCEDURE reemplazar_itinerario(p_nombre text, p_municipio text, p_estado text, p_puntos jsonb)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  PERFORM 1 FROM ruta WHERE (nombre_ruta, municipio_ruta, estado_ruta) =
    (p_nombre, p_municipio, p_estado) FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La ruta del itinerario no existe.' USING ERRCODE = '23503';
  END IF;

  DELETE FROM ruta_punto WHERE (nombre_ruta, municipio_ruta, estado_ruta) =
    (p_nombre, p_municipio, p_estado);
  INSERT INTO ruta_punto (nombre_ruta, municipio_ruta, estado_ruta, orden,
    nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado, codigo_oficial)
  SELECT p_nombre, p_municipio, p_estado, posicion,
    punto->'hito'->>0, punto->'hito'->>1, punto->'hito'->>2, punto->'hito'->>3, punto->>'parada'
  FROM jsonb_array_elements(p_puntos) WITH ORDINALITY AS puntos(punto, posicion);
END;
$$;

-- Comercial (T05): experiencias promocionales y credenciales para hitos.
CREATE TABLE experiencia (
  id_experiencia integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  titulo varchar(120) NOT NULL CHECK (btrim(titulo) <> ''),
  fecha_activacion date NOT NULL,
  fecha_vencimiento date NOT NULL,
  descripcion text NOT NULL CHECK (btrim(descripcion) <> ''),
  precio_total numeric(12, 2) NOT NULL CONSTRAINT m24_experiencia_precio CHECK (precio_total >= 0),
  cupo_max integer NOT NULL CONSTRAINT m23_experiencia_cupo_minimo CHECK (cupo_max >= 1),
  porcentaje_descuento numeric(5, 2) NOT NULL CONSTRAINT m24_experiencia_descuento CHECK (porcentaje_descuento BETWEEN 0 AND 100),
  codigo_promocional varchar(30) CHECK (codigo_promocional ~ '^[A-Z0-9]+(-[A-Z0-9]+)*$'),
  rif_comercio varchar(20) NOT NULL REFERENCES comercio ON UPDATE CASCADE ON DELETE RESTRICT,
  id_guia varchar(20) NOT NULL,
  nombre_ruta varchar(80) NOT NULL,
  municipio_ruta varchar(60) NOT NULL,
  estado_ruta varchar(60) NOT NULL,
  CONSTRAINT ak_experiencia_titulo_fecha UNIQUE (titulo, fecha_activacion),
  CONSTRAINT m22_experiencia_vigencia CHECK (fecha_vencimiento > fecha_activacion),
  CONSTRAINT m26_experiencia_guia FOREIGN KEY (nombre_ruta, municipio_ruta, estado_ruta, id_guia)
    REFERENCES ruta_guia ON UPDATE CASCADE DEFERRABLE INITIALLY DEFERRED
);

CREATE INDEX ix_experiencia_promocion ON experiencia (codigo_promocional)
  WHERE codigo_promocional IS NOT NULL;
CREATE INDEX ix_experiencia_ruta ON experiencia (nombre_ruta, municipio_ruta, estado_ruta, id_guia);

CREATE TABLE experiencia_incluye_hito (
  id_experiencia integer REFERENCES experiencia ON DELETE CASCADE,
  nombre_hito varchar(80),
  nombre_parroquia varchar(60),
  nombre_municipio varchar(60),
  nombre_estado varchar(60),
  PRIMARY KEY (id_experiencia, nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado),
  FOREIGN KEY (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
    REFERENCES hito ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE credencial (
  codigo varchar(40) PRIMARY KEY CHECK (codigo ~ '^[A-Z0-9]+(-[A-Z0-9]+)*$'),
  fecha_hora_visita timestamp(0) NOT NULL CHECK (isfinite(fecha_hora_visita)),
  monto numeric(12, 2) NOT NULL CONSTRAINT m29_credencial_monto CHECK (monto >= 0),
  cantidad_beneficiarios integer NOT NULL CONSTRAINT m29_credencial_beneficiarios CHECK (cantidad_beneficiarios >= 1),
  estado text NOT NULL DEFAULT 'Emitido' CONSTRAINT m28_credencial_estado CHECK (estado IN ('Emitido', 'Canjeado', 'Cancelado', 'Vencido')),
  nro_documento varchar(32) NOT NULL REFERENCES visitante (documento_ref) ON UPDATE CASCADE ON DELETE RESTRICT,
  nombre_hito varchar(80) NOT NULL,
  nombre_parroquia varchar(60) NOT NULL,
  nombre_municipio varchar(60) NOT NULL,
  nombre_estado varchar(60) NOT NULL,
  id_experiencia integer,
  id_validador varchar(20) REFERENCES validador ON UPDATE CASCADE ON DELETE RESTRICT,
  fecha_hora_canje timestamp(0) CHECK (isfinite(fecha_hora_canje)),
  CONSTRAINT fk_credencial_hito FOREIGN KEY (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
    REFERENCES hito ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_credencial_experiencia_hito
    FOREIGN KEY (id_experiencia, nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
    REFERENCES experiencia_incluye_hito ON UPDATE CASCADE DEFERRABLE INITIALLY DEFERRED,
  CONSTRAINT m30_credencial_canje CHECK (
    (estado = 'Canjeado' AND id_validador IS NOT NULL AND fecha_hora_canje IS NOT NULL)
    OR (estado <> 'Canjeado' AND id_validador IS NULL AND fecha_hora_canje IS NULL)
  )
);

CREATE INDEX ix_credencial_experiencia ON credencial (id_experiencia);
CREATE INDEX ix_credencial_hito ON credencial (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado);

-- El cupo máximo se aplica al grupo de cada credencial. Las fechas de la
-- promoción se cuentan de manera inclusiva, incluso para detectar solapamientos.
CREATE FUNCTION validar_experiencia(p_id integer) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  e experiencia%ROWTYPE;
BEGIN
  SELECT * INTO e FROM experiencia WHERE id_experiencia = p_id;
  IF NOT FOUND THEN RETURN; END IF;

  IF e.codigo_promocional IS NOT NULL AND EXISTS (
    SELECT 1 FROM experiencia otra WHERE otra.id_experiencia <> p_id
      AND otra.codigo_promocional = e.codigo_promocional
      AND otra.fecha_activacion <= e.fecha_vencimiento
      AND e.fecha_activacion <= otra.fecha_vencimiento
  ) THEN
    RAISE EXCEPTION 'El código promocional ya se usa durante ese período.'
      USING ERRCODE = '23514', CONSTRAINT = 'm25_experiencia_codigo_vigente';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM experiencia_incluye_hito WHERE id_experiencia = p_id) THEN
    RAISE EXCEPTION 'La experiencia debe incluir al menos un hito.'
      USING ERRCODE = '23514', CONSTRAINT = 't14_experiencia_hitos';
  END IF;

  IF EXISTS (
    SELECT 1 FROM experiencia_incluye_hito h
    WHERE h.id_experiencia = p_id AND NOT EXISTS (
      SELECT 1 FROM ruta_punto p
      WHERE (p.nombre_ruta, p.municipio_ruta, p.estado_ruta) =
            (e.nombre_ruta, e.municipio_ruta, e.estado_ruta)
        AND (p.nombre_hito, p.nombre_parroquia, p.nombre_municipio, p.nombre_estado) =
            (h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado)
    )
  ) THEN
    RAISE EXCEPTION 'Todos los hitos de la experiencia deben figurar en el itinerario de su ruta.'
      USING ERRCODE = '23514', CONSTRAINT = 'm27_experiencia_hito_ruta';
  END IF;

  IF EXISTS (
    SELECT 1 FROM credencial c WHERE c.id_experiencia = p_id AND c.estado IN ('Emitido', 'Canjeado')
      AND (c.fecha_hora_visita::date NOT BETWEEN e.fecha_activacion AND e.fecha_vencimiento
        OR c.cantidad_beneficiarios > e.cupo_max)
  ) THEN
    RAISE EXCEPTION 'La vigencia o el cupo no corresponde a una credencial de la experiencia.'
      USING ERRCODE = '23514', CONSTRAINT = 'ck_credencial_experiencia_cupo_vigencia';
  END IF;
END;
$$;

CREATE FUNCTION verificar_cambio_experiencia() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP <> 'DELETE' THEN PERFORM validar_experiencia(NEW.id_experiencia); END IF;
  IF TG_OP = 'DELETE' OR (TG_OP = 'UPDATE' AND OLD.id_experiencia <> NEW.id_experiencia) THEN
    PERFORM validar_experiencia(OLD.id_experiencia);
  END IF;
  RETURN NULL;
END;
$$;

CREATE FUNCTION verificar_itinerario_experiencias() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  afectada integer;
BEGIN
  FOR afectada IN SELECT id_experiencia FROM experiencia e
    WHERE (e.nombre_ruta, e.municipio_ruta, e.estado_ruta) =
          (OLD.nombre_ruta, OLD.municipio_ruta, OLD.estado_ruta)
  LOOP
    PERFORM validar_experiencia(afectada);
  END LOOP;
  RETURN NULL;
END;
$$;

CREATE TRIGGER bloquear_experiencia BEFORE INSERT OR UPDATE OR DELETE ON experiencia
  FOR EACH STATEMENT EXECUTE FUNCTION bloquear_cambios_itinerario();
CREATE TRIGGER bloquear_experiencia_hito BEFORE INSERT OR UPDATE OR DELETE ON experiencia_incluye_hito
  FOR EACH STATEMENT EXECUTE FUNCTION bloquear_cambios_itinerario();
CREATE TRIGGER bloquear_credencial BEFORE INSERT OR UPDATE OR DELETE ON credencial
  FOR EACH STATEMENT EXECUTE FUNCTION bloquear_cambios_itinerario();
CREATE TRIGGER bloquear_horario_para_canje BEFORE INSERT OR UPDATE OR DELETE ON hito_horario
  FOR EACH STATEMENT EXECUTE FUNCTION bloquear_cambios_itinerario();

CREATE CONSTRAINT TRIGGER verificar_experiencia AFTER INSERT OR UPDATE ON experiencia
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION verificar_cambio_experiencia();
CREATE CONSTRAINT TRIGGER verificar_experiencia_hito AFTER INSERT OR UPDATE OR DELETE ON experiencia_incluye_hito
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION verificar_cambio_experiencia();
CREATE CONSTRAINT TRIGGER verificar_experiencias_en_ruta AFTER UPDATE OR DELETE ON ruta_punto
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION verificar_itinerario_experiencias();

CREATE FUNCTION estado_credencial(p_estado text, p_visita timestamp) RETURNS text
LANGUAGE sql STABLE AS $$
  SELECT CASE WHEN p_estado = 'Emitido'
     AND p_visita::date < (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas')::date
    THEN 'Vencido' ELSE p_estado END
$$;

CREATE FUNCTION verificar_credencial() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  reservada hito%ROWTYPE;
  promo experiencia%ROWTYPE;
  dias text[] := ARRAY['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.estado <> 'Cancelado' THEN
      RAISE EXCEPTION 'Solo se puede borrar una credencial cancelada.'
        USING ERRCODE = '23514', CONSTRAINT = 'ck_credencial_baja';
    END IF;
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' AND (OLD.codigo, OLD.id_emision) IS DISTINCT FROM (NEW.codigo, NEW.id_emision) THEN
    RAISE EXCEPTION 'El código de una credencial es permanente.'
      USING ERRCODE = '23514', CONSTRAINT = 'ck_credencial_codigo_permanente';
  END IF;
  IF TG_OP = 'INSERT' AND NEW.estado <> 'Emitido' THEN
    RAISE EXCEPTION 'Una credencial nueva debe quedar emitida.'
      USING ERRCODE = '23514', CONSTRAINT = 'ck_credencial_emision';
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.estado <> 'Emitido' AND
    (NEW.estado, NEW.fecha_hora_visita, NEW.monto, NEW.cantidad_beneficiarios, NEW.fecha_hora_canje)
    IS DISTINCT FROM
    (OLD.estado, OLD.fecha_hora_visita, OLD.monto, OLD.cantidad_beneficiarios, OLD.fecha_hora_canje) THEN
    RAISE EXCEPTION 'Una credencial finalizada no puede reabrirse ni cambiar su visita o canje.'
      USING ERRCODE = '23514', CONSTRAINT = 'ck_credencial_transicion';
  END IF;

  IF NEW.estado IN ('Emitido', 'Canjeado') THEN
    SELECT * INTO reservada FROM hito WHERE
      (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado) =
      (NEW.nombre_hito, NEW.nombre_parroquia, NEW.nombre_municipio, NEW.nombre_estado);
    IF (TG_OP = 'INSERT' OR OLD.estado = 'Emitido') AND
        reservada.estado_operativo = 'cerrado permanentemente' THEN
      RAISE EXCEPTION 'El hito está cerrado permanentemente.'
        USING ERRCODE = '23514', CONSTRAINT = 'm32_credencial_hito_cerrado';
    END IF;
    IF NEW.id_experiencia IS NOT NULL THEN
      SELECT * INTO promo FROM experiencia WHERE id_experiencia = NEW.id_experiencia;
      IF FOUND AND (NEW.fecha_hora_visita::date NOT BETWEEN promo.fecha_activacion AND promo.fecha_vencimiento
                    OR NEW.cantidad_beneficiarios > promo.cupo_max) THEN
        RAISE EXCEPTION 'La fecha o la cantidad de beneficiarios está fuera de la vigencia o del cupo de la experiencia.'
          USING ERRCODE = '23514', CONSTRAINT = 'ck_credencial_experiencia_cupo_vigencia';
      END IF;
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.estado = 'Emitido' AND NEW.estado = 'Canjeado' AND
    (NEW.fecha_hora_canje::date <> NEW.fecha_hora_visita::date OR
      (reservada.libre_acceso IS FALSE AND NOT EXISTS (
        SELECT 1 FROM hito_horario h
        WHERE (h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado) =
              (NEW.nombre_hito, NEW.nombre_parroquia, NEW.nombre_municipio, NEW.nombre_estado)
          AND h.dia = dias[extract(isodow FROM NEW.fecha_hora_canje)::integer]
          AND NEW.fecha_hora_canje::time BETWEEN h.apertura AND h.cierre
      ))) THEN
    RAISE EXCEPTION 'El canje debe ser el día de la visita y dentro del horario autorizado del hito.'
      USING ERRCODE = '23514', CONSTRAINT = 'm31_credencial_horario_canje';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER verificar_credencial_cambio BEFORE INSERT OR UPDATE OR DELETE ON credencial
  FOR EACH ROW EXECUTE FUNCTION verificar_credencial();

-- La hora del canje la asigna el servidor en la zona de la visita.
CREATE PROCEDURE canjear_credencial(p_codigo text, p_validador text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  UPDATE credencial SET estado = 'Canjeado', id_validador = p_validador,
    fecha_hora_canje = date_trunc('second', clock_timestamp() AT TIME ZONE 'America/Caracas')
  WHERE codigo = p_codigo AND estado_credencial(estado, fecha_hora_visita) = 'Emitido';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La credencial ya fue utilizada, venció, se canceló o no existe.'
      USING ERRCODE = '23514', CONSTRAINT = 'ck_credencial_canje_disponible';
  END IF;
END;
$$;

-- Monitoreo y comunidad (T06).
CREATE TABLE incidencia (
  nro_reporte integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_usuario_reporta varchar(30) NOT NULL REFERENCES usuario ON UPDATE CASCADE ON DELETE RESTRICT,
  nombre_hito varchar(80), nombre_parroquia varchar(60), nombre_municipio varchar(60), nombre_estado varchar(60),
  codigo_via varchar(20) REFERENCES via ON UPDATE CASCADE ON DELETE RESTRICT,
  FOREIGN KEY (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado) REFERENCES hito MATCH FULL ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_incidencia_objetivo CHECK ((nombre_hito IS NULL) <> (codigo_via IS NULL)),
  narrativa text NOT NULL CHECK (btrim(narrativa) <> ''),
  severidad text NOT NULL CONSTRAINT m33_incidencia_severidad CHECK (severidad IN ('Bajo','Medio','Crítico')),
  estado text NOT NULL CONSTRAINT m33_incidencia_estado CHECK (estado IN ('Preliminar','Activa','Resuelta')),
  fecha_hora_deteccion timestamp NOT NULL CHECK (isfinite(fecha_hora_deteccion)),
  fecha_estimada_resolucion timestamp NOT NULL CHECK (isfinite(fecha_estimada_resolucion)),
  fecha_prorroga timestamp CHECK (isfinite(fecha_prorroga)),
  justificacion text,
  rif_institucion_confirma varchar(20) REFERENCES institucion ON UPDATE CASCADE ON DELETE RESTRICT,
  fecha_hora_confirmacion timestamp,
  rif_institucion_cierra varchar(20) REFERENCES institucion ON UPDATE CASCADE ON DELETE RESTRICT,
  fecha_hora_cierre timestamp,
  CONSTRAINT m35_incidencia_fechas CHECK (fecha_estimada_resolucion > fecha_hora_deteccion
    AND (fecha_prorroga IS NULL OR fecha_prorroga > fecha_estimada_resolucion)),
  CONSTRAINT t17_incidencia_prorroga CHECK ((fecha_prorroga IS NULL) = (justificacion IS NULL)
    AND (justificacion IS NULL OR btrim(justificacion) <> '')),
  CONSTRAINT t16_incidencia_actos CHECK (
    (rif_institucion_confirma IS NULL) = (fecha_hora_confirmacion IS NULL)
    AND (rif_institucion_cierra IS NULL) = (fecha_hora_cierre IS NULL)),
  CONSTRAINT m39_incidencia_cierre CHECK ((estado = 'Resuelta') = (rif_institucion_cierra IS NOT NULL)),
  CONSTRAINT m40_incidencia_cronologia CHECK (
    (fecha_hora_confirmacion IS NULL OR (isfinite(fecha_hora_confirmacion) AND fecha_hora_confirmacion > fecha_hora_deteccion))
    AND (fecha_hora_cierre IS NULL OR (isfinite(fecha_hora_cierre) AND fecha_hora_cierre > fecha_hora_deteccion
      AND (fecha_hora_confirmacion IS NULL OR fecha_hora_cierre > fecha_hora_confirmacion)))),
  CONSTRAINT m41_incidencia_misma_institucion CHECK (
    rif_institucion_confirma IS NULL OR rif_institucion_cierra IS NULL OR rif_institucion_confirma = rif_institucion_cierra)
);
CREATE INDEX ix_incidencia_reportante ON incidencia (id_usuario_reporta);

CREATE FUNCTION incidencia_en_plazo(p_estimada timestamp, p_prorroga timestamp) RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT coalesce(p_prorroga, p_estimada)::date >= (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas')::date
$$;

CREATE FUNCTION validar_reportante_incidencia(p_tipo text, p_estado text, p_confirmada boolean)
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF p_tipo = 'COMERCIO' THEN
    RAISE EXCEPTION 'Un comercio no puede reportar incidencias.'
      USING ERRCODE = '23514', CONSTRAINT = 'm34_incidencia_reportante';
  END IF;
  IF p_tipo IN ('VISITANTE','GUIA') AND (p_estado = 'Preliminar') = p_confirmada THEN
    RAISE EXCEPTION 'Los reportes de visitantes o guías requieren confirmación institucional.'
      USING ERRCODE = '23514', CONSTRAINT = 'm36_incidencia_confirmacion';
  END IF;
  IF p_tipo = 'INSTITUCION' AND p_estado = 'Preliminar' THEN
    RAISE EXCEPTION 'Un reporte institucional comienza activo.'
      USING ERRCODE = '23514', CONSTRAINT = 'm37_incidencia_estado_inicial';
  END IF;
END;
$$;

CREATE FUNCTION controlar_incidencia() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE tipo_reportante text;
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.estado <> 'Resuelta' THEN
      RAISE EXCEPTION 'Solo se pueden borrar incidencias resueltas.'
        USING ERRCODE = '23514', CONSTRAINT = 'ck_incidencia_baja';
    END IF;
    RETURN OLD;
  END IF;

  SELECT tipo INTO tipo_reportante FROM usuario WHERE id_usuario = NEW.id_usuario_reporta;
  IF TG_OP = 'INSERT' THEN
    IF NEW.rif_institucion_confirma IS NOT NULL OR NEW.rif_institucion_cierra IS NOT NULL THEN
      RAISE EXCEPTION 'Los actos institucionales se registran después del reporte.'
        USING ERRCODE = '23514', CONSTRAINT = 'ck_incidencia_registro';
    END IF;
    NEW.estado := CASE WHEN tipo_reportante = 'INSTITUCION' THEN 'Activa' ELSE 'Preliminar' END;
  ELSIF (OLD.estado = 'Resuelta' AND NEW.estado <> 'Resuelta')
      OR (OLD.estado = 'Activa' AND NEW.estado = 'Preliminar')
      OR (OLD.fecha_hora_confirmacion IS NOT NULL AND OLD.fecha_hora_confirmacion IS DISTINCT FROM NEW.fecha_hora_confirmacion)
      OR (OLD.fecha_hora_cierre IS NOT NULL AND OLD.fecha_hora_cierre IS DISTINCT FROM NEW.fecha_hora_cierre) THEN
    RAISE EXCEPTION 'Una confirmación o un cierre registrado no se puede revertir.'
      USING ERRCODE = '23514', CONSTRAINT = 'ck_incidencia_transicion';
  END IF;

  PERFORM validar_reportante_incidencia(tipo_reportante, NEW.estado, NEW.rif_institucion_confirma IS NOT NULL);
  IF NEW.estado = 'Activa' AND NOT incidencia_en_plazo(NEW.fecha_estimada_resolucion, NEW.fecha_prorroga) THEN
    RAISE EXCEPTION 'Para activar la incidencia, la resolución estimada o la prórroga debe estar vigente.'
      USING ERRCODE = '23514', CONSTRAINT = 'm38_incidencia_vigencia';
  END IF;
  RETURN NEW;
END;
$$;

CREATE FUNCTION validar_incidencias_usuario() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE reporte record;
BEGIN
  FOR reporte IN SELECT estado, rif_institucion_confirma FROM incidencia WHERE id_usuario_reporta = NEW.id_usuario
  LOOP
    PERFORM validar_reportante_incidencia(NEW.tipo, reporte.estado, reporte.rif_institucion_confirma IS NOT NULL);
  END LOOP;
  RETURN NEW;
END;
$$;

CREATE TRIGGER controlar_incidencia_cambio BEFORE INSERT OR UPDATE OR DELETE ON incidencia
  FOR EACH ROW EXECUTE FUNCTION controlar_incidencia();
CREATE TRIGGER verificar_tipo_reportante AFTER UPDATE ON usuario FOR EACH ROW
  WHEN (OLD.tipo IS DISTINCT FROM NEW.tipo) EXECUTE FUNCTION validar_incidencias_usuario();
CREATE TRIGGER bloquear_incidencia BEFORE INSERT OR UPDATE OR DELETE ON incidencia
  FOR EACH STATEMENT EXECUTE FUNCTION bloquear_cambios_itinerario();
CREATE TRIGGER bloquear_tipo_reportante BEFORE UPDATE OF tipo ON usuario
  FOR EACH STATEMENT EXECUTE FUNCTION bloquear_cambios_itinerario();

CREATE PROCEDURE gestionar_incidencia(p_reporte integer, p_accion text, p_institucion text,
  p_severidad text, p_prorroga timestamp, p_justificacion text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE ahora timestamp := clock_timestamp() AT TIME ZONE 'America/Caracas';
BEGIN
  CASE p_accion
    WHEN 'confirmar' THEN
      UPDATE incidencia SET estado = 'Activa', rif_institucion_confirma = p_institucion,
        fecha_hora_confirmacion = ahora, severidad = p_severidad
      WHERE nro_reporte = p_reporte AND estado = 'Preliminar';
    WHEN 'prorrogar' THEN
      IF p_prorroga IS NULL OR nullif(btrim(p_justificacion),'') IS NULL OR NOT EXISTS (
        SELECT 1 FROM institucion WHERE rif = p_institucion
      ) THEN
        RAISE EXCEPTION 'Selecciona una institución y justifica la fecha de prórroga.'
          USING ERRCODE = '23514', CONSTRAINT = 't17_incidencia_prorroga';
      END IF;
      UPDATE incidencia SET fecha_prorroga = p_prorroga, justificacion = p_justificacion
      WHERE nro_reporte = p_reporte AND estado IN ('Preliminar','Activa')
        AND (fecha_prorroga IS NULL OR p_prorroga > fecha_prorroga)
        AND (rif_institucion_confirma IS NULL OR rif_institucion_confirma = p_institucion);
    WHEN 'cerrar' THEN
      UPDATE incidencia SET estado = 'Resuelta', rif_institucion_cierra = p_institucion,
        fecha_hora_cierre = greatest(ahora, fecha_hora_confirmacion + interval '1 microsecond')
      WHERE nro_reporte = p_reporte AND estado = 'Activa';
    ELSE
      RAISE EXCEPTION 'Acción inválida.'
        USING ERRCODE = '23514', CONSTRAINT = 'ck_incidencia_accion';
  END CASE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La acción no corresponde al estado de la incidencia o a la institución.'
      USING ERRCODE = '23514', CONSTRAINT = 'ck_incidencia_accion';
  END IF;
END;
$$;

CREATE TABLE recorrido (
  nro_documento varchar(32) REFERENCES visitante (documento_ref) ON UPDATE CASCADE ON DELETE RESTRICT,
  fecha_hora timestamp(0) CHECK (isfinite(fecha_hora)),
  nombre_ruta varchar(80) NOT NULL, municipio_ruta varchar(60) NOT NULL, estado_ruta varchar(60) NOT NULL,
  fecha_completado timestamp CHECK (isfinite(fecha_completado) AND fecha_completado > fecha_hora),
  PRIMARY KEY (nro_documento, fecha_hora),
  FOREIGN KEY (nombre_ruta, municipio_ruta, estado_ruta) REFERENCES ruta ON UPDATE CASCADE ON DELETE RESTRICT
);
CREATE TABLE visita (
  nro_documento varchar(32) REFERENCES visitante (documento_ref) ON UPDATE CASCADE ON DELETE RESTRICT,
  nombre_hito varchar(80), nombre_parroquia varchar(60), nombre_municipio varchar(60), nombre_estado varchar(60),
  fecha_hora timestamp(0) CHECK (isfinite(fecha_hora)),
  PRIMARY KEY (nro_documento, nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado, fecha_hora),
  FOREIGN KEY (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado) REFERENCES hito ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE evaluacion (
  codigo integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nro_documento varchar(32) NOT NULL REFERENCES visitante (documento_ref) ON UPDATE CASCADE ON DELETE RESTRICT,
  nombre_hito varchar(80), nombre_parroquia varchar(60), nombre_municipio varchar(60), nombre_estado varchar(60),
  nombre_ruta varchar(80), municipio_ruta varchar(60), estado_ruta varchar(60),
  FOREIGN KEY (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado) REFERENCES hito MATCH FULL ON UPDATE CASCADE ON DELETE RESTRICT,
  FOREIGN KEY (nombre_ruta, municipio_ruta, estado_ruta) REFERENCES ruta MATCH FULL ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_evaluacion_objetivo CHECK ((nombre_hito IS NULL) <> (nombre_ruta IS NULL)),
  calificacion smallint NOT NULL CONSTRAINT m42_evaluacion_calificacion CHECK (calificacion BETWEEN 1 AND 5),
  indice_seguridad smallint NOT NULL CONSTRAINT m42_evaluacion_seguridad CHECK (indice_seguridad BETWEEN 1 AND 5),
  fecha_emision timestamp NOT NULL DEFAULT (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas') CHECK (isfinite(fecha_emision)),
  opinion text NOT NULL CHECK (btrim(opinion) <> ''),
  verificado boolean NOT NULL DEFAULT true CONSTRAINT m45_evaluacion_verificada CHECK (verificado)
);
CREATE INDEX ix_evaluacion_hito ON evaluacion (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado);
CREATE INDEX ix_recorrido_ruta ON recorrido (nombre_ruta, municipio_ruta, estado_ruta);



CREATE FUNCTION comprobar_evidencia_evaluacion() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM evaluacion e WHERE NOT evaluacion_tiene_evidencia(e)
      AND (TG_TABLE_NAME <> 'evaluacion' OR e.codigo = (to_jsonb(NEW)->>'codigo')::integer)) THEN
    RAISE EXCEPTION 'La evaluación requiere una visita o un recorrido completado anterior a su emisión.'
      USING ERRCODE = '23514', CONSTRAINT = 'm43_m44_evaluacion_verificada';
  END IF;
  RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER verificar_evaluacion_evidencia AFTER INSERT OR UPDATE ON evaluacion
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION comprobar_evidencia_evaluacion();
CREATE CONSTRAINT TRIGGER verificar_recorrido_evidencia AFTER UPDATE OR DELETE ON recorrido
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION comprobar_evidencia_evaluacion();
CREATE CONSTRAINT TRIGGER verificar_visita_evidencia AFTER UPDATE OR DELETE ON visita
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION comprobar_evidencia_evaluacion();
CREATE CONSTRAINT TRIGGER verificar_itinerario_evidencia AFTER UPDATE OR DELETE ON ruta_punto
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION comprobar_evidencia_evaluacion();

CREATE TRIGGER bloquear_evaluacion BEFORE INSERT OR UPDATE OR DELETE ON evaluacion
  FOR EACH STATEMENT EXECUTE FUNCTION bloquear_cambios_itinerario();
CREATE TRIGGER bloquear_recorrido BEFORE INSERT OR UPDATE OR DELETE ON recorrido
  FOR EACH STATEMENT EXECUTE FUNCTION bloquear_cambios_itinerario();
CREATE TRIGGER bloquear_visita BEFORE INSERT OR UPDATE OR DELETE ON visita
  FOR EACH STATEMENT EXECUTE FUNCTION bloquear_cambios_itinerario();



-- ---------------------------------------------------------------------------
-- T07: procedimientos y funciones de negocio de territorio, patrimonio,
-- movilidad y actores.
-- ---------------------------------------------------------------------------

-- R06: el promedio se guarda en la fila del hito y se recalcula cuando cambian
-- sus evaluaciones. La función también resuelve consultas puntuales.
CREATE OR REPLACE FUNCTION calcular_calificacion_promedio(
  p_nombre_hito text,
  p_nombre_parroquia text,
  p_nombre_municipio text,
  p_nombre_estado text
) RETURNS numeric
LANGUAGE sql STABLE AS $$
  SELECT round(avg(e.calificacion)::numeric, 2)
    FROM evaluacion e
   WHERE (e.nombre_hito, e.nombre_parroquia, e.nombre_municipio, e.nombre_estado)
       = (p_nombre_hito, p_nombre_parroquia, p_nombre_municipio, p_nombre_estado)
$$;

CREATE OR REPLACE FUNCTION fn_evaluacion_actualiza_promedio()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP <> 'DELETE' AND NEW.nombre_hito IS NOT NULL THEN
    UPDATE hito
       SET calificacion_promedio = calcular_calificacion_promedio(
             NEW.nombre_hito, NEW.nombre_parroquia, NEW.nombre_municipio, NEW.nombre_estado)
     WHERE (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
         = (NEW.nombre_hito, NEW.nombre_parroquia, NEW.nombre_municipio, NEW.nombre_estado);
  END IF;

  IF TG_OP <> 'INSERT' AND OLD.nombre_hito IS NOT NULL
     AND (TG_OP = 'DELETE'
          OR (OLD.nombre_hito, OLD.nombre_parroquia, OLD.nombre_municipio, OLD.nombre_estado)
             IS DISTINCT FROM
             (NEW.nombre_hito, NEW.nombre_parroquia, NEW.nombre_municipio, NEW.nombre_estado)) THEN
    UPDATE hito
       SET calificacion_promedio = calcular_calificacion_promedio(
             OLD.nombre_hito, OLD.nombre_parroquia, OLD.nombre_municipio, OLD.nombre_estado)
     WHERE (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
         = (OLD.nombre_hito, OLD.nombre_parroquia, OLD.nombre_municipio, OLD.nombre_estado);
  END IF;

  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_evaluacion_actualiza_promedio
  AFTER INSERT OR UPDATE OR DELETE ON evaluacion
  FOR EACH ROW
  EXECUTE FUNCTION fn_evaluacion_actualiza_promedio();

-- R03–R05: reemplaza los horarios de un hito en una sola operación. Los
-- triggers existentes validan libre_acceso, rango y día único.
CREATE OR REPLACE PROCEDURE reemplazar_horarios_hito(
  p_nombre_hito text,
  p_nombre_parroquia text,
  p_nombre_municipio text,
  p_nombre_estado text,
  p_horarios jsonb
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  PERFORM 1 FROM hito
   WHERE (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
       = (p_nombre_hito, p_nombre_parroquia, p_nombre_municipio, p_nombre_estado)
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El hito de los horarios no existe.' USING ERRCODE = '23503';
  END IF;

  DELETE FROM hito_horario
   WHERE (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
       = (p_nombre_hito, p_nombre_parroquia, p_nombre_municipio, p_nombre_estado);

  INSERT INTO hito_horario
    (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado, dia, apertura, cierre)
  SELECT p_nombre_hito, p_nombre_parroquia, p_nombre_municipio, p_nombre_estado,
         horario->>'dia', (horario->>'apertura')::time, (horario->>'cierre')::time
    FROM jsonb_array_elements(coalesce(p_horarios, '[]'::jsonb)) AS horario;
END;
$$;

-- ---------------------------------------------------------------------------
-- Reportes R-01 a R-04
-- Cada reporte es una función de solo lectura sobre las tablas del negocio.
-- ---------------------------------------------------------------------------

-- R-01: afluencia por ruta. Cuenta los recorridos del período, los visitantes
-- distintos, la hora de mayor demanda y la variación contra el período anterior
-- de igual duración.
CREATE OR REPLACE FUNCTION reporte_afluencia_ruta(
  p_desde date DEFAULT (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas')::date - 29,
  p_hasta date DEFAULT (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas')::date
)
RETURNS TABLE (
  nombre_ruta          text,
  municipio_ruta       text,
  estado_ruta          text,
  total_recorridos     bigint,
  visitantes           bigint,
  completados          bigint,
  hora_pico            integer,
  recorridos_hora_pico bigint,
  promedio_diario      numeric,
  variacion_porcentual numeric
)
LANGUAGE plpgsql STABLE AS $$
BEGIN
  IF p_desde IS NULL OR p_hasta IS NULL THEN
    RAISE EXCEPTION 'El reporte requiere las dos fechas del período.'
      USING ERRCODE = '22023';
  END IF;
  IF p_desde > p_hasta THEN
    RAISE EXCEPTION 'La fecha inicial del reporte es posterior a la final.'
      USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  WITH periodos AS (
    SELECT p_desde AS desde, p_hasta AS hasta,
           p_desde - (p_hasta - p_desde + 1) AS desde_previo,
           p_desde - 1 AS hasta_previo
  ),
  actual AS (
    SELECT r.nombre_ruta, r.municipio_ruta, r.estado_ruta,
           count(*) AS total,
           count(DISTINCT r.nro_documento) AS visitantes,
           count(*) FILTER (WHERE r.fecha_completado IS NOT NULL) AS completados
      FROM recorrido r
      CROSS JOIN periodos p
     WHERE r.fecha_hora::date BETWEEN p.desde AND p.hasta
     GROUP BY r.nombre_ruta, r.municipio_ruta, r.estado_ruta
  ),
  previo AS (
    SELECT r.nombre_ruta, r.municipio_ruta, r.estado_ruta, count(*) AS total
      FROM recorrido r
      CROSS JOIN periodos p
     WHERE r.fecha_hora::date BETWEEN p.desde_previo AND p.hasta_previo
     GROUP BY r.nombre_ruta, r.municipio_ruta, r.estado_ruta
  ),
  pico AS (
    SELECT DISTINCT ON (r.nombre_ruta, r.municipio_ruta, r.estado_ruta)
           r.nombre_ruta, r.municipio_ruta, r.estado_ruta,
           extract(hour FROM r.fecha_hora)::integer AS hora,
           count(*) AS total
      FROM recorrido r
      CROSS JOIN periodos p
     WHERE r.fecha_hora::date BETWEEN p.desde AND p.hasta
     GROUP BY r.nombre_ruta, r.municipio_ruta, r.estado_ruta,
              extract(hour FROM r.fecha_hora)
     ORDER BY r.nombre_ruta, r.municipio_ruta, r.estado_ruta,
              count(*) DESC, extract(hour FROM r.fecha_hora)
  )
  SELECT a.nombre_ruta::text, a.municipio_ruta::text, a.estado_ruta::text,
         a.total, a.visitantes, a.completados,
         pico.hora, pico.total,
         round(a.total::numeric / (p.hasta - p.desde + 1), 2),
         CASE WHEN coalesce(prev.total, 0) = 0 THEN NULL
              ELSE round((a.total - prev.total) * 100.0 / prev.total, 2)
         END
    FROM actual a
    CROSS JOIN periodos p
    LEFT JOIN previo prev
      ON (prev.nombre_ruta, prev.municipio_ruta, prev.estado_ruta)
       = (a.nombre_ruta, a.municipio_ruta, a.estado_ruta)
    LEFT JOIN pico
      ON (pico.nombre_ruta, pico.municipio_ruta, pico.estado_ruta)
       = (a.nombre_ruta, a.municipio_ruta, a.estado_ruta)
   ORDER BY a.total DESC, a.nombre_ruta;
END;
$$;

-- R-02: incidencias activas por zona. La zona de una incidencia sobre un hito es
-- su parroquia; una vía no tiene parroquia en el modelo, así que su zona es la
-- propia vía. El promedio de resolución usa las incidencias ya resueltas de la
-- zona, para priorizar intervenciones con historia de demora.
CREATE OR REPLACE FUNCTION reporte_incidencias_zona(
  p_estado    text DEFAULT NULL,
  p_municipio text DEFAULT NULL
)
RETURNS TABLE (
  zona                      text,
  nombre_estado             text,
  nombre_municipio          text,
  nombre_parroquia          text,
  severidad                 text,
  incidencias_activas       bigint,
  elementos_afectados       text,
  total_zona                bigint,
  promedio_resolucion_horas numeric
)
LANGUAGE sql STABLE AS $$
  WITH base AS (
    SELECT
      CASE WHEN i.nombre_hito IS NOT NULL
           THEN i.nombre_parroquia || ', ' || i.nombre_municipio || ', ' || i.nombre_estado
           ELSE 'Vía ' || v.nombre
      END AS zona,
      i.nombre_estado    AS estado_zona,
      i.nombre_municipio AS municipio_zona,
      i.nombre_parroquia AS parroquia_zona,
      CASE WHEN i.nombre_hito IS NOT NULL
           THEN 'Hito: ' || i.nombre_hito
           ELSE 'Vía: ' || v.nombre
      END AS elemento,
      i.severidad AS severidad_incidencia,
      i.estado    AS estado_incidencia,
      i.fecha_hora_deteccion,
      i.fecha_hora_cierre
    FROM incidencia i
    LEFT JOIN via v ON v.codigo = i.codigo_via
  ),
  activas AS (
    SELECT b.zona, b.estado_zona, b.municipio_zona, b.parroquia_zona,
           b.severidad_incidencia,
           count(*) AS incidencias,
           string_agg(DISTINCT b.elemento, ', ' ORDER BY b.elemento) AS elementos
      FROM base b
     WHERE b.estado_incidencia IN ('Preliminar', 'Activa')
     GROUP BY b.zona, b.estado_zona, b.municipio_zona, b.parroquia_zona,
              b.severidad_incidencia
  ),
  resolucion AS (
    SELECT b.zona,
           round(avg(extract(epoch FROM (b.fecha_hora_cierre - b.fecha_hora_deteccion))
                     / 3600), 2) AS promedio
      FROM base b
     WHERE b.estado_incidencia = 'Resuelta'
       AND b.fecha_hora_cierre IS NOT NULL
     GROUP BY b.zona
  )
  SELECT a.zona, a.estado_zona, a.municipio_zona, a.parroquia_zona,
         a.severidad_incidencia, a.incidencias, a.elementos,
         sum(a.incidencias) OVER (PARTITION BY a.zona),
         r.promedio
    FROM activas a
    LEFT JOIN resolucion r ON r.zona = a.zona
   WHERE (p_estado IS NULL OR a.estado_zona = p_estado)
     AND (p_municipio IS NULL OR a.municipio_zona = p_municipio)
   ORDER BY sum(a.incidencias) OVER (PARTITION BY a.zona) DESC,
            a.zona,
            CASE a.severidad_incidencia
              WHEN 'Crítico' THEN 1
              WHEN 'Medio'   THEN 2
              ELSE 3
            END;
$$;

-- R-03: estado de conservación de los hitos. Cruza el estado operativo con las
-- visitas, las evaluaciones y las incidencias para clasificar cada hito.
CREATE OR REPLACE FUNCTION reporte_conservacion_hitos(
  p_estado    text DEFAULT NULL,
  p_parroquia text DEFAULT NULL
)
RETURNS TABLE (
  nombre_hito           text,
  nombre_parroquia      text,
  nombre_municipio      text,
  nombre_estado         text,
  estado_operativo      text,
  calificacion_promedio numeric,
  total_visitas         bigint,
  total_evaluaciones    bigint,
  incidencias_activas   bigint,
  incidencias_criticas  bigint,
  ultima_incidencia     timestamp,
  estado_conservacion   text
)
LANGUAGE sql STABLE AS $$
  WITH visitas AS (
    SELECT v.nombre_hito, v.nombre_parroquia, v.nombre_municipio, v.nombre_estado,
           count(*) AS total
      FROM visita v
     GROUP BY v.nombre_hito, v.nombre_parroquia, v.nombre_municipio, v.nombre_estado
  ),
  evaluaciones AS (
    SELECT e.nombre_hito, e.nombre_parroquia, e.nombre_municipio, e.nombre_estado,
           count(*) AS total
      FROM evaluacion e
     WHERE e.nombre_hito IS NOT NULL
     GROUP BY e.nombre_hito, e.nombre_parroquia, e.nombre_municipio, e.nombre_estado
  ),
  incidencias AS (
    SELECT i.nombre_hito, i.nombre_parroquia, i.nombre_municipio, i.nombre_estado,
           count(*) FILTER (WHERE i.estado IN ('Preliminar', 'Activa')) AS activas,
           count(*) FILTER (WHERE i.estado IN ('Preliminar', 'Activa')
                              AND i.severidad = 'Crítico') AS criticas,
           max(i.fecha_hora_deteccion) AS ultima
      FROM incidencia i
     WHERE i.nombre_hito IS NOT NULL
     GROUP BY i.nombre_hito, i.nombre_parroquia, i.nombre_municipio, i.nombre_estado
  ),
  base AS (
    SELECT h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado,
           h.estado_operativo, h.calificacion_promedio,
           coalesce(v.total, 0) AS visitas,
           coalesce(e.total, 0) AS evaluaciones,
           coalesce(i.activas, 0) AS activas,
           coalesce(i.criticas, 0) AS criticas,
           i.ultima
      FROM hito h
      LEFT JOIN visitas v
        ON (v.nombre_hito, v.nombre_parroquia, v.nombre_municipio, v.nombre_estado)
         = (h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado)
      LEFT JOIN evaluaciones e
        ON (e.nombre_hito, e.nombre_parroquia, e.nombre_municipio, e.nombre_estado)
         = (h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado)
      LEFT JOIN incidencias i
        ON (i.nombre_hito, i.nombre_parroquia, i.nombre_municipio, i.nombre_estado)
         = (h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado)
  )
  SELECT b.nombre_hito, b.nombre_parroquia, b.nombre_municipio, b.nombre_estado,
         b.estado_operativo, b.calificacion_promedio,
         b.visitas, b.evaluaciones, b.activas, b.criticas, b.ultima,
         CASE
           WHEN b.estado_operativo = 'cerrado permanentemente' THEN 'Fuera de servicio'
           WHEN b.criticas > 0 THEN 'Crítico'
           WHEN b.estado_operativo = 'en restauración' THEN 'En restauración'
           WHEN b.estado_operativo = 'clausurado temporalmente' THEN 'Clausurado'
           WHEN b.activas > 0 THEN 'En observación'
           ELSE 'Óptimo'
         END
    FROM base b
   WHERE (p_estado IS NULL OR b.nombre_estado = p_estado)
     AND (p_parroquia IS NULL OR b.nombre_parroquia = p_parroquia)
   ORDER BY CASE
              WHEN b.estado_operativo = 'cerrado permanentemente' THEN 1
              WHEN b.criticas > 0 THEN 2
              WHEN b.estado_operativo = 'en restauración' THEN 3
              WHEN b.estado_operativo = 'clausurado temporalmente' THEN 4
              WHEN b.activas > 0 THEN 5
              ELSE 6
            END,
            b.nombre_hito;
$$;

-- R-04: guías certificados. Lista los guías con sus idiomas, especialidades y
-- rutas asignadas, con filtros opcionales por zona, idioma y especialidad.
CREATE OR REPLACE FUNCTION reporte_guias_certificados(
  p_zona         text DEFAULT NULL,
  p_idioma       text DEFAULT NULL,
  p_especialidad text DEFAULT NULL
)
RETURNS TABLE (
  id_guia          text,
  rtn              text,
  licencia         text,
  acreditacion     text,
  zona_asignada    text,
  tarifa_hora      numeric,
  anios_trayectoria integer,
  idiomas          text,
  especialidades   text,
  rutas_asignadas  bigint
)
LANGUAGE sql STABLE AS $$
  SELECT g.id_guia, g.rtn, g.licencia, g.acreditacion, g.zona_asignada,
         g.tarifa_hora, g.anios_trayectoria,
         coalesce(idi.idiomas, ''),
         coalesce(esp.especialidades, ''),
         coalesce(rg.total, 0)
    FROM guia g
    LEFT JOIN (
      SELECT i.id_guia, string_agg(i.idioma, ', ' ORDER BY i.idioma) AS idiomas
        FROM guia_idioma i
       GROUP BY i.id_guia
    ) idi ON idi.id_guia = g.id_guia
    LEFT JOIN (
      SELECT e.id_guia,
             string_agg(e.especialidad, ', ' ORDER BY e.especialidad) AS especialidades
        FROM guia_especialidad e
       GROUP BY e.id_guia
    ) esp ON esp.id_guia = g.id_guia
    LEFT JOIN (
      SELECT rg.id_guia, count(*) AS total
        FROM ruta_guia rg
       GROUP BY rg.id_guia
    ) rg ON rg.id_guia = g.id_guia
   WHERE (p_zona IS NULL OR g.zona_asignada = p_zona)
     AND (p_idioma IS NULL OR EXISTS (
           SELECT 1 FROM guia_idioma i
            WHERE i.id_guia = g.id_guia AND i.idioma = p_idioma))
     AND (p_especialidad IS NULL OR EXISTS (
           SELECT 1 FROM guia_especialidad e
            WHERE e.id_guia = g.id_guia AND e.especialidad = p_especialidad))
   ORDER BY g.zona_asignada, g.id_guia;
$$;

-- R-05 a R-08: reportes de Axel.
CREATE FUNCTION reporte_experiencias_vigentes(p_desde date, p_hasta date, p_comercio text)
RETURNS TABLE (id integer, experiencia text, comercio text, ruta text, inicio text, fin text,
  cupo integer, descuento float8, precio float8)
LANGUAGE sql STABLE AS $$
  SELECT e.id_experiencia, e.titulo::text, c.razon_social::text, e.nombre_ruta::text,
    to_char(e.fecha_activacion,'YYYY-MM-DD'), to_char(e.fecha_vencimiento,'YYYY-MM-DD'),
    e.cupo_max, e.porcentaje_descuento::float8, e.precio_total::float8
  FROM experiencia e JOIN comercio c ON c.rif = e.rif_comercio
  WHERE e.fecha_activacion <= p_hasta AND e.fecha_vencimiento >= p_desde
    AND (p_comercio IS NULL OR c.rif = p_comercio)
  ORDER BY e.fecha_activacion, e.titulo, e.id_experiencia
$$;

CREATE FUNCTION reporte_evaluaciones_seguridad(p_desde date, p_hasta date, p_tipo text)
RETURNS TABLE (id jsonb, tipo text, elemento text, zona text, total integer,
  calificacion float8, seguridad float8, comentarios jsonb)
LANGUAGE sql STABLE AS $$
  WITH opiniones AS (
    SELECT e.*, CASE WHEN e.nombre_ruta IS NULL THEN 'Hito' ELSE 'Ruta' END AS clase
    FROM evaluacion e
    WHERE e.fecha_emision >= p_desde AND e.fecha_emision < p_hasta + 1 AND e.verificado
  )
  SELECT jsonb_build_array(e.clase,e.nombre_hito,e.nombre_parroquia,e.nombre_municipio,e.nombre_estado,
                          e.nombre_ruta,e.municipio_ruta,e.estado_ruta),
    e.clase, coalesce(e.nombre_hito,e.nombre_ruta)::text,
    concat_ws(', ',e.nombre_parroquia,coalesce(e.nombre_municipio,e.municipio_ruta),
      coalesce(e.nombre_estado,e.estado_ruta)),
    count(*)::integer, round(avg(e.calificacion),2)::float8, round(avg(e.indice_seguridad),2)::float8,
    jsonb_agg(e.opinion ORDER BY e.fecha_emision DESC,e.codigo DESC)
  FROM opiniones e
  WHERE p_tipo IS NULL OR e.clase = p_tipo
  GROUP BY e.clase,e.nombre_hito,e.nombre_parroquia,e.nombre_municipio,e.nombre_estado,
    e.nombre_ruta,e.municipio_ruta,e.estado_ruta
  ORDER BY e.clase, coalesce(e.nombre_hito,e.nombre_ruta), 4
$$;

CREATE FUNCTION reporte_paradas_operativas(p_estado text, p_modalidad text)
RETURNS TABLE (codigo text, parada text, modalidad text, estado text, via text,
  "estadoVia" text, latitud float8, longitud float8, elevacion float8)
LANGUAGE sql STABLE AS $$
  SELECT p.codigo_oficial::text, p.nombre::text, p.modalidad::text, p.estado_operativo::text,
    v.nombre::text, v.estado::text, p.latitud::float8, p.longitud::float8, p.elevacion::float8
  FROM parada p JOIN via v ON v.codigo = p.codigo_via
  WHERE (p_estado IS NULL OR p.estado_operativo = p_estado)
    AND (p_modalidad IS NULL OR p.modalidad = p_modalidad)
  ORDER BY p.estado_operativo, p.nombre, p.codigo_oficial
$$;

CREATE FUNCTION reporte_comercios_aliados(p_fecha date, p_categoria text)
RETURNS TABLE (rif text, comercio text, categoria text, aforo integer, horario text,
  "totalExperiencias" integer, experiencias jsonb)
LANGUAGE sql STABLE AS $$
  SELECT c.rif::text, c.razon_social::text, c.categoria_comercial::text, c.aforo, c.horario::text,
    count(e.id_experiencia)::integer,
    coalesce(jsonb_agg(e.titulo ORDER BY e.titulo,e.id_experiencia)
      FILTER (WHERE e.id_experiencia IS NOT NULL),'[]'::jsonb)
  FROM comercio c LEFT JOIN experiencia e ON e.rif_comercio = c.rif
    AND p_fecha BETWEEN e.fecha_activacion AND e.fecha_vencimiento
  WHERE p_categoria IS NULL OR c.categoria_comercial = p_categoria
  GROUP BY c.rif
  ORDER BY c.razon_social,c.rif
$$;

-- VA-03: cada emisión tiene identidad propia, incluso si se reutiliza
-- el código visible después de eliminar una credencial cancelada.
ALTER TABLE credencial ADD COLUMN id_emision uuid NOT NULL DEFAULT gen_random_uuid();

CREATE TABLE intento_verificacion_credencial (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  registrado_en timestamptz NOT NULL DEFAULT clock_timestamp(),
  huella varchar(64) NOT NULL CHECK (huella ~ '^[0-9a-f]{64}$'),
  resultado text NOT NULL CHECK (resultado IN (
    'Formato inválido', 'Firma inválida', 'No encontrada', 'Emitido', 'Canjeado', 'Cancelado', 'Vencido'
  ))
);

CREATE FUNCTION registrar_verificacion_credencial(
  p_huella text, p_codigo text, p_emision uuid, p_error text
) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE resultado text;
BEGIN
  IF p_error IN ('Formato inválido', 'Firma inválida') AND p_codigo IS NULL AND p_emision IS NULL THEN
    resultado := p_error;
  ELSIF p_error IS NULL AND p_codigo IS NOT NULL AND p_emision IS NOT NULL THEN
    SELECT public.estado_credencial(c.estado, c.fecha_hora_visita) INTO resultado
      FROM public.credencial c WHERE c.codigo = p_codigo AND c.id_emision = p_emision;
    resultado := coalesce(resultado, 'No encontrada');
  ELSE
    RAISE EXCEPTION 'Datos de verificación inconsistentes.' USING ERRCODE = '23514';
  END IF;
  INSERT INTO public.intento_verificacion_credencial (huella, resultado) VALUES (p_huella, resultado);
  RETURN resultado;
END;
$$;

-- VA-04: puntos de control e historial de recorridos guiados.
ALTER TABLE recorrido
  ADD COLUMN minutos_verificacion integer CHECK (minutos_verificacion > 0),
  ADD COLUMN operador_inicio varchar(30) REFERENCES usuario ON UPDATE CASCADE ON DELETE RESTRICT,
  ADD COLUMN emision_cierre uuid UNIQUE,
  ADD CONSTRAINT ck_recorrido_guiado CHECK (
    (minutos_verificacion IS NULL AND operador_inicio IS NULL AND emision_cierre IS NULL)
    OR (minutos_verificacion IS NOT NULL AND operador_inicio IS NOT NULL
        AND (fecha_completado IS NULL) = (emision_cierre IS NULL))
  );

CREATE UNIQUE INDEX uq_recorrido_guiado_abierto
  ON recorrido (nro_documento, nombre_ruta, municipio_ruta, estado_ruta)
  WHERE minutos_verificacion IS NOT NULL AND fecha_completado IS NULL;

CREATE TABLE recorrido_hito (
  nro_documento varchar(32),
  inicio timestamp(0),
  orden integer CHECK (orden > 0),
  nombre_hito varchar(80) NOT NULL,
  nombre_parroquia varchar(60) NOT NULL,
  nombre_municipio varchar(60) NOT NULL,
  nombre_estado varchar(60) NOT NULL,
  marcado_en timestamp CHECK (marcado_en >= inicio AND isfinite(marcado_en)),
  marcado_por varchar(30) REFERENCES usuario ON UPDATE CASCADE ON DELETE RESTRICT,
  PRIMARY KEY (nro_documento, inicio, orden),
  FOREIGN KEY (nro_documento, inicio) REFERENCES recorrido ON UPDATE CASCADE ON DELETE RESTRICT,
  FOREIGN KEY (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
    REFERENCES hito ON UPDATE CASCADE ON DELETE RESTRICT,
  CHECK ((marcado_en IS NULL) = (marcado_por IS NULL))
);

CREATE FUNCTION validar_operador_recorrido(p_operador text)
RETURNS void LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  PERFORM 1 FROM usuario WHERE id_usuario = p_operador AND tipo IN ('GUIA', 'INSTITUCION') FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Seleccioná un guía u operador institucional.' USING ERRCODE = '23514';
  END IF;
END;
$$;

CREATE FUNCTION iniciar_recorrido_guiado(p_visitante text, p_nombre text, p_municipio text,
  p_estado text, p_operador text)
RETURNS timestamp LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE
  inicio timestamp;
  minutos integer;
BEGIN
  PERFORM pg_advisory_xact_lock(562840, 4);
  PERFORM validar_operador_recorrido(p_operador);
  SELECT fecha_hora INTO inicio FROM recorrido
  WHERE (nro_documento, nombre_ruta, municipio_ruta, estado_ruta) =
    (p_visitante, p_nombre, p_municipio, p_estado)
    AND minutos_verificacion IS NOT NULL AND fecha_completado IS NULL;
  IF FOUND THEN RETURN inicio; END IF;

  SELECT duracion_estimada INTO minutos FROM ruta
  WHERE (nombre_ruta, municipio_ruta, estado_ruta) = (p_nombre, p_municipio, p_estado);
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La ruta no existe.' USING ERRCODE = '23514';
  END IF;
  inicio := date_trunc('second', clock_timestamp() AT TIME ZONE 'America/Caracas');
  INSERT INTO recorrido (nro_documento, fecha_hora, nombre_ruta, municipio_ruta, estado_ruta,
    minutos_verificacion, operador_inicio)
  VALUES (p_visitante, inicio, p_nombre, p_municipio, p_estado, minutos, p_operador);

  INSERT INTO recorrido_hito (nro_documento, inicio, orden, nombre_hito, nombre_parroquia,
    nombre_municipio, nombre_estado)
  SELECT p_visitante, inicio, orden, nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado
  FROM ruta_punto
  WHERE (nombre_ruta, municipio_ruta, estado_ruta) = (p_nombre, p_municipio, p_estado)
    AND nombre_hito IS NOT NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La ruta requiere al menos un hito para verificarse.' USING ERRCODE = '23514';
  END IF;
  RETURN inicio;
END;
$$;

CREATE PROCEDURE marcar_hito_recorrido(p_visitante text, p_inicio timestamp, p_orden integer,
  p_operador text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
BEGIN
  PERFORM validar_operador_recorrido(p_operador);
  PERFORM 1 FROM recorrido WHERE (nro_documento, fecha_hora) = (p_visitante, p_inicio)
    AND minutos_verificacion IS NOT NULL AND fecha_completado IS NULL FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El recorrido guiado no existe o ya está cerrado.' USING ERRCODE = '23514';
  END IF;
  PERFORM 1 FROM recorrido_hito WHERE (nro_documento, inicio, orden) = (p_visitante, p_inicio, p_orden)
    AND marcado_en IS NOT NULL;
  IF FOUND THEN RETURN; END IF;
  UPDATE recorrido_hito
  SET marcado_en = clock_timestamp() AT TIME ZONE 'America/Caracas', marcado_por = p_operador
  WHERE (nro_documento, inicio, orden) = (p_visitante, p_inicio, p_orden)
    AND p_orden = (SELECT min(orden) FROM recorrido_hito
      WHERE (nro_documento, inicio) = (p_visitante, p_inicio) AND marcado_en IS NULL);
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Marcá el siguiente hito siguiendo el orden del itinerario.' USING ERRCODE = '23514';
  END IF;
END;
$$;

CREATE PROCEDURE cerrar_recorrido_guiado(p_visitante text, p_inicio timestamp, p_codigo text,
  p_emision uuid)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE
  viaje recorrido%ROWTYPE;
  ahora timestamp;
BEGIN
  PERFORM pg_advisory_xact_lock(562840, 4);
  SELECT * INTO viaje FROM recorrido
  WHERE (nro_documento, fecha_hora) = (p_visitante, p_inicio)
    AND minutos_verificacion IS NOT NULL FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El recorrido guiado no existe.' USING ERRCODE = '23514';
  END IF;
  IF viaje.fecha_completado IS NOT NULL THEN
    IF viaje.emision_cierre = p_emision THEN RETURN; END IF;
    RAISE EXCEPTION 'El recorrido guiado ya está cerrado.' USING ERRCODE = '23514';
  END IF;
  IF EXISTS (SELECT 1 FROM recorrido_hito
      WHERE (nro_documento, inicio) = (p_visitante, p_inicio) AND marcado_en IS NULL) THEN
    RAISE EXCEPTION 'Quedan hitos del itinerario por registrar.' USING ERRCODE = '23514';
  END IF;
  ahora := clock_timestamp() AT TIME ZONE 'America/Caracas';
  IF ahora < p_inicio + make_interval(mins => viaje.minutos_verificacion) THEN
    RAISE EXCEPTION 'Todavía no se cumple la duración mínima de % min.', viaje.minutos_verificacion
      USING ERRCODE = '23514';
  END IF;

  PERFORM 1 FROM credencial c
    WHERE c.codigo = p_codigo AND c.id_emision = p_emision AND c.nro_documento = p_visitante
      AND c.estado IN ('Emitido','Canjeado') AND c.fecha_hora_visita::date = ahora::date
      AND (c.id_experiencia IS NULL OR EXISTS (SELECT 1 FROM experiencia e
        WHERE e.id_experiencia = c.id_experiencia
          AND (e.nombre_ruta,e.municipio_ruta,e.estado_ruta) =
              (viaje.nombre_ruta,viaje.municipio_ruta,viaje.estado_ruta)))
      AND EXISTS (SELECT 1 FROM recorrido_hito h
        WHERE (h.nro_documento, h.inicio) = (p_visitante, p_inicio)
          AND (h.nombre_hito,h.nombre_parroquia,h.nombre_municipio,h.nombre_estado) =
              (c.nombre_hito,c.nombre_parroquia,c.nombre_municipio,c.nombre_estado))
      FOR SHARE OF c;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La credencial no está vigente para este visitante y recorrido.' USING ERRCODE = '23514';
  END IF;
  IF EXISTS (SELECT 1 FROM recorrido WHERE emision_cierre = p_emision) THEN
    RAISE EXCEPTION 'La credencial ya verificó otro recorrido.' USING ERRCODE = '23514';
  END IF;
  UPDATE recorrido SET fecha_completado = ahora, emision_cierre = p_emision
  WHERE (nro_documento, fecha_hora) = (p_visitante, p_inicio);
END;
$$;

CREATE PROCEDURE completar_recorrido(p_visitante text, p_inicio timestamp)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(562840, 4);
  UPDATE recorrido r SET fecha_completado = clock_timestamp() AT TIME ZONE 'America/Caracas'
  WHERE (r.nro_documento,r.fecha_hora) = (p_visitante,p_inicio)
    AND r.minutos_verificacion IS NULL AND r.fecha_completado IS NULL
    AND NOT EXISTS (SELECT 1 FROM recorrido guiado
      WHERE (guiado.nro_documento,guiado.nombre_ruta,guiado.municipio_ruta,guiado.estado_ruta) =
        (r.nro_documento,r.nombre_ruta,r.municipio_ruta,r.estado_ruta)
        AND guiado.minutos_verificacion IS NOT NULL AND guiado.fecha_completado IS NULL);
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El recorrido no existe, ya se completó o requiere verificación guiada.'
      USING ERRCODE = '23514', CONSTRAINT = 'ck_recorrido_completar';
  END IF;
END;
$$;

CREATE FUNCTION evaluacion_tiene_evidencia(e evaluacion) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT CASE WHEN e.nombre_ruta IS NOT NULL THEN EXISTS (
    SELECT 1 FROM recorrido r WHERE r.nro_documento = e.nro_documento
      AND (r.nombre_ruta,r.municipio_ruta,r.estado_ruta) = (e.nombre_ruta,e.municipio_ruta,e.estado_ruta)
      AND r.fecha_completado <= e.fecha_emision
  ) ELSE EXISTS (
    SELECT 1 FROM visita v WHERE v.nro_documento = e.nro_documento
      AND (v.nombre_hito,v.nombre_parroquia,v.nombre_municipio,v.nombre_estado) =
          (e.nombre_hito,e.nombre_parroquia,e.nombre_municipio,e.nombre_estado)
      AND v.fecha_hora <= e.fecha_emision
  ) OR EXISTS (
    SELECT 1 FROM recorrido r JOIN ruta_punto p USING (nombre_ruta, municipio_ruta, estado_ruta)
    WHERE r.nro_documento = e.nro_documento AND r.fecha_completado <= e.fecha_emision
      AND r.minutos_verificacion IS NULL
      AND (p.nombre_hito,p.nombre_parroquia,p.nombre_municipio,p.nombre_estado) =
          (e.nombre_hito,e.nombre_parroquia,e.nombre_municipio,e.nombre_estado)
  ) OR EXISTS (
    SELECT 1 FROM recorrido r JOIN recorrido_hito h
      ON (h.nro_documento,h.inicio) = (r.nro_documento,r.fecha_hora)
    WHERE r.nro_documento = e.nro_documento AND r.fecha_completado <= e.fecha_emision
      AND h.marcado_en IS NOT NULL
      AND (h.nombre_hito,h.nombre_parroquia,h.nombre_municipio,h.nombre_estado) =
          (e.nombre_hito,e.nombre_parroquia,e.nombre_municipio,e.nombre_estado)
  ) END
$$;

-- ============================================================================
-- Consultas del enunciado y de la Primera Entrega que faltaban (C-01, C-03,
-- C-04, C-07, P-09 y P-10). Son funciones de solo lectura.
-- ============================================================================

-- Distancia en metros entre dos coordenadas (fórmula de Haversine).
CREATE FUNCTION distancia_metros(
  p_lat1 float8, p_lon1 float8, p_lat2 float8, p_lon2 float8
) RETURNS float8 LANGUAGE sql IMMUTABLE AS $$
  SELECT 6371000 * 2 * asin(least(1, sqrt(
    power(sin(radians(p_lat2 - p_lat1) / 2), 2) +
    cos(radians(p_lat1)) * cos(radians(p_lat2)) *
    power(sin(radians(p_lon2 - p_lon1) / 2), 2)
  )));
$$;

-- C-01 y P-10: qué recursos 3D deben cargarse en la vista AR. Devuelve los puntos
-- de anclaje cuyo radio de activación alcanza la posición indicada.
CREATE FUNCTION anclajes_cercanos(
  p_latitud float8,
  p_longitud float8,
  p_elevacion float8 DEFAULT NULL,
  p_radio_max float8 DEFAULT NULL
) RETURNS TABLE (
  codigo text,
  nombre_hito text,
  nombre_parroquia text,
  nombre_municipio text,
  nombre_estado text,
  id_recurso_3d text,
  radio_activacion float8,
  distancia_metros float8,
  diferencia_altitud float8
) LANGUAGE sql STABLE AS $$
  SELECT p.codigo,
         p.nombre_hito,
         p.nombre_parroquia,
         p.nombre_municipio,
         p.nombre_estado,
         p.id_recurso_3d,
         p.radio_activacion::float8,
         round(distancia_metros(p_latitud, p_longitud, p.latitud::float8, p.longitud::float8)::numeric, 2)::float8,
         CASE WHEN p_elevacion IS NULL THEN NULL ELSE (p.altitud - p_elevacion)::float8 END
    FROM punto_anclaje p
   WHERE distancia_metros(p_latitud, p_longitud, p.latitud::float8, p.longitud::float8)
         <= p.radio_activacion
     AND (p_radio_max IS NULL OR
          distancia_metros(p_latitud, p_longitud, p.latitud::float8, p.longitud::float8)
          <= p_radio_max)
   ORDER BY 8;
$$;

-- C-03: tiempo estimado de llegada desde el inicio a cada punto del itinerario.
-- La duración estimada de la ruta se reparte en proporción a la distancia recorrida.
CREATE FUNCTION tiempos_itinerario(
  p_nombre_ruta text, p_municipio text, p_estado text
) RETURNS TABLE (
  orden integer,
  clase text,
  nombre text,
  distancia_km float8,
  minutos integer
) LANGUAGE sql STABLE AS $$
  WITH puntos AS (
    SELECT rp.orden,
           CASE WHEN rp.nombre_hito IS NOT NULL THEN 'Hito' ELSE 'Parada' END AS clase,
           coalesce(rp.nombre_hito, s.nombre) AS nombre,
           coalesce(h.latitud, s.latitud)::float8 AS latitud,
           coalesce(h.longitud, s.longitud)::float8 AS longitud
      FROM ruta_punto rp
      LEFT JOIN hito h
        ON (h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado) =
           (rp.nombre_hito, rp.nombre_parroquia, rp.nombre_municipio, rp.nombre_estado)
      LEFT JOIN parada s ON s.codigo_oficial = rp.codigo_oficial
     WHERE (rp.nombre_ruta, rp.municipio_ruta, rp.estado_ruta) =
           (p_nombre_ruta, p_municipio, p_estado)
  ),
  tramos AS (
    SELECT orden, clase, nombre,
           CASE WHEN lag(latitud) OVER (ORDER BY orden) IS NULL THEN 0
                ELSE distancia_metros(
                  lag(latitud) OVER (ORDER BY orden),
                  lag(longitud) OVER (ORDER BY orden),
                  latitud, longitud) / 1000
           END AS tramo_km
      FROM puntos
  ),
  acumulado AS (
    SELECT orden, clase, nombre, sum(tramo_km) OVER (ORDER BY orden) AS km
      FROM tramos
  )
  SELECT a.orden,
         a.clase,
         a.nombre,
         round(a.km::numeric, 3)::float8 AS distancia_km,
         CASE WHEN coalesce((SELECT max(km) FROM acumulado), 0) = 0 THEN 0
              ELSE round(
                (SELECT duracion_estimada FROM ruta
                  WHERE (nombre_ruta, municipio_ruta, estado_ruta) =
                        (p_nombre_ruta, p_municipio, p_estado))::numeric
                * a.km / (SELECT max(km) FROM acumulado)
              )::int
         END AS minutos
    FROM acumulado a
   ORDER BY a.orden;
$$;

-- C-04: incidencias críticas activas en la vía de una parada de transporte.
CREATE FUNCTION incidencias_criticas_de_parada(p_codigo_oficial text)
RETURNS TABLE (
  nro_reporte integer,
  via text,
  narrativa text,
  severidad text,
  estado text,
  fecha_deteccion timestamp,
  fecha_estimada_resolucion timestamp
) LANGUAGE sql STABLE AS $$
  SELECT i.nro_reporte, v.nombre, i.narrativa, i.severidad, i.estado,
         i.fecha_hora_deteccion, i.fecha_estimada_resolucion
    FROM incidencia i
    JOIN parada p ON p.codigo_via = i.codigo_via
    JOIN via v ON v.codigo = i.codigo_via
   WHERE p.codigo_oficial = p_codigo_oficial
     AND i.estado = 'Activa'
     AND i.severidad = 'Crítico'
   ORDER BY i.fecha_hora_deteccion DESC;
$$;

-- C-07: secuencia ordenada de paradas e hitos entre un origen y un destino, en
-- cada ruta cuyo itinerario contiene ambos.
CREATE FUNCTION secuencia_origen_destino(
  p_origen text, p_origen_parroquia text, p_origen_municipio text, p_origen_estado text,
  p_destino text, p_destino_parroquia text, p_destino_municipio text, p_destino_estado text
) RETURNS TABLE (
  nombre_ruta text,
  municipio_ruta text,
  estado_ruta text,
  orden integer,
  clase text,
  nombre text
) LANGUAGE sql STABLE AS $$
  WITH rutas_comunes AS (
    SELECT rp.nombre_ruta, rp.municipio_ruta, rp.estado_ruta
      FROM ruta_punto rp
     WHERE (rp.nombre_hito, rp.nombre_parroquia, rp.nombre_municipio, rp.nombre_estado) =
           (p_origen, p_origen_parroquia, p_origen_municipio, p_origen_estado)
    INTERSECT
    SELECT rp.nombre_ruta, rp.municipio_ruta, rp.estado_ruta
      FROM ruta_punto rp
     WHERE (rp.nombre_hito, rp.nombre_parroquia, rp.nombre_municipio, rp.nombre_estado) =
           (p_destino, p_destino_parroquia, p_destino_municipio, p_destino_estado)
  ),
  limites AS (
    SELECT rc.nombre_ruta, rc.municipio_ruta, rc.estado_ruta,
           min(rp.orden) FILTER (WHERE
             (rp.nombre_hito, rp.nombre_parroquia, rp.nombre_municipio, rp.nombre_estado) =
             (p_origen, p_origen_parroquia, p_origen_municipio, p_origen_estado)) AS desde,
           max(rp.orden) FILTER (WHERE
             (rp.nombre_hito, rp.nombre_parroquia, rp.nombre_municipio, rp.nombre_estado) =
             (p_destino, p_destino_parroquia, p_destino_municipio, p_destino_estado)) AS hasta
      FROM rutas_comunes rc
      JOIN ruta_punto rp USING (nombre_ruta, municipio_ruta, estado_ruta)
     GROUP BY rc.nombre_ruta, rc.municipio_ruta, rc.estado_ruta
  )
  SELECT l.nombre_ruta, l.municipio_ruta, l.estado_ruta, rp.orden,
         CASE WHEN rp.nombre_hito IS NOT NULL THEN 'Hito' ELSE 'Parada' END,
         coalesce(rp.nombre_hito, s.nombre)
    FROM limites l
    JOIN ruta_punto rp USING (nombre_ruta, municipio_ruta, estado_ruta)
    LEFT JOIN parada s ON s.codigo_oficial = rp.codigo_oficial
   WHERE rp.orden BETWEEN least(l.desde, l.hasta) AND greatest(l.desde, l.hasta)
   ORDER BY l.nombre_ruta, rp.orden;
$$;

-- P-09: hitos que comparten exactamente la misma coordenada espacial.
CREATE FUNCTION hitos_coordenada_repetida()
RETURNS TABLE (
  latitud numeric,
  longitud numeric,
  cantidad integer,
  hitos text
) LANGUAGE sql STABLE AS $$
  SELECT h.latitud, h.longitud, count(*)::int,
         string_agg(h.nombre_hito || ' (' || h.nombre_parroquia || ')', ', ' ORDER BY h.nombre_hito)
    FROM hito h
   GROUP BY h.latitud, h.longitud
  HAVING count(*) > 1
   ORDER BY count(*) DESC, h.latitud, h.longitud;
$$;

-- C-05: visitantes que completaron un recorrido, verificaron su paso por un hito
-- (marca del recorrido guiado o visita registrada) y dejaron al menos una evaluación.
CREATE FUNCTION visitantes_actividad_verificada() RETURNS TABLE (
  documento text,
  nombre text,
  recorridos_completados integer,
  hitos_verificados integer,
  evaluaciones integer
) LANGUAGE sql STABLE AS $$
  SELECT v.documento_ref::text,
         concat_ws(' ', v.nombres, v.apellidos),
         (SELECT count(*)::int FROM recorrido r
           WHERE r.nro_documento = v.documento_ref AND r.fecha_completado IS NOT NULL),
         ((SELECT count(*)::int FROM recorrido_hito h
             JOIN recorrido r ON (h.nro_documento, h.inicio) = (r.nro_documento, r.fecha_hora)
            WHERE r.nro_documento = v.documento_ref AND h.marcado_en IS NOT NULL)
          + (SELECT count(*)::int FROM visita p WHERE p.nro_documento = v.documento_ref)),
         (SELECT count(*)::int FROM evaluacion e WHERE e.nro_documento = v.documento_ref)
    FROM visitante v
   WHERE EXISTS (SELECT 1 FROM recorrido r
                  WHERE r.nro_documento = v.documento_ref AND r.fecha_completado IS NOT NULL)
     AND EXISTS (SELECT 1 FROM recorrido_hito h
                  WHERE h.nro_documento = v.documento_ref AND h.marcado_en IS NOT NULL
                 UNION ALL
                 SELECT 1 FROM visita p WHERE p.nro_documento = v.documento_ref)
     AND EXISTS (SELECT 1 FROM evaluacion e WHERE e.nro_documento = v.documento_ref)
   ORDER BY 2, 1;
$$;

-- C-06: comercios aliados con experiencias promocionales vigentes en una ruta,
-- en la fecha indicada (por defecto, hoy en Caracas).
CREATE FUNCTION comercios_aliados_en_ruta(
  p_nombre_ruta text, p_municipio text, p_estado text, p_fecha date DEFAULT NULL
) RETURNS TABLE (
  rif text,
  razon_social text,
  categoria_comercial text,
  aforo integer,
  experiencias_vigentes integer
) LANGUAGE sql STABLE AS $$
  SELECT c.rif, c.razon_social, c.categoria_comercial, c.aforo, count(*)::int
    FROM experiencia e
    JOIN comercio c ON c.rif = e.rif_comercio
   WHERE (e.nombre_ruta, e.municipio_ruta, e.estado_ruta) = (p_nombre_ruta, p_municipio, p_estado)
     AND coalesce(p_fecha, (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas')::date)
         BETWEEN e.fecha_activacion AND e.fecha_vencimiento
   GROUP BY c.rif, c.razon_social, c.categoria_comercial, c.aforo
   ORDER BY c.razon_social;
$$;

-- C-09: experiencias promocionales vigentes para una ruta en una fecha.
CREATE FUNCTION experiencias_vigentes_en_ruta(
  p_nombre_ruta text, p_municipio text, p_estado text, p_fecha date DEFAULT NULL
) RETURNS TABLE (
  id_experiencia integer,
  titulo text,
  fecha_activacion date,
  fecha_vencimiento date,
  precio_total numeric,
  cupo_max integer,
  porcentaje_descuento numeric,
  codigo_promocional text,
  comercio text
) LANGUAGE sql STABLE AS $$
  SELECT e.id_experiencia, e.titulo::text, e.fecha_activacion, e.fecha_vencimiento,
         e.precio_total, e.cupo_max, e.porcentaje_descuento, e.codigo_promocional,
         c.razon_social
    FROM experiencia e
    LEFT JOIN comercio c ON c.rif = e.rif_comercio
   WHERE (e.nombre_ruta, e.municipio_ruta, e.estado_ruta) = (p_nombre_ruta, p_municipio, p_estado)
     AND coalesce(p_fecha, (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas')::date)
         BETWEEN e.fecha_activacion AND e.fecha_vencimiento
   ORDER BY e.fecha_activacion, e.titulo;
$$;

-- ============================================================================
-- Participaciones (1,n) del modelo relacional: T01, T02 y T03.
-- Se comprueban al confirmar la transacción, porque el alta de un estado o de un
-- municipio debe poder crear sus hijos en el mismo bloque antes de verificar.
-- ============================================================================

CREATE FUNCTION validar_participacion_territorio() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM estado e
     WHERE NOT EXISTS (SELECT 1 FROM municipio m WHERE m.nombre_estado = e.nombre_estado)
  ) OR EXISTS (
    SELECT 1 FROM municipio m
     WHERE NOT EXISTS (
       SELECT 1 FROM parroquia p
        WHERE (p.nombre_municipio, p.nombre_estado) =
              (m.nombre_municipio, m.nombre_estado)
     )
  ) THEN
    RAISE EXCEPTION 'T01/T02: cada estado debe tener al menos un municipio y cada municipio al menos una parroquia.'
      USING ERRCODE = '23514', CONSTRAINT = 't01_t02_participacion_territorio';
  END IF;
  RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER t01_t02_estado
  AFTER INSERT OR UPDATE ON estado
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW
  EXECUTE FUNCTION validar_participacion_territorio();

CREATE CONSTRAINT TRIGGER t01_t02_municipio
  AFTER INSERT OR UPDATE ON municipio
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW
  EXECUTE FUNCTION validar_participacion_territorio();

CREATE CONSTRAINT TRIGGER t01_t02_parroquia
  AFTER UPDATE ON parroquia
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW
  EXECUTE FUNCTION validar_participacion_territorio();

CREATE FUNCTION validar_hito_categoria() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM hito h
     WHERE NOT EXISTS (
       SELECT 1 FROM hito_categoria hc
        WHERE (hc.nombre_hito, hc.nombre_parroquia, hc.nombre_municipio, hc.nombre_estado) =
              (h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado)
     )
  ) THEN
    RAISE EXCEPTION 'T03: cada hito debe pertenecer al menos a una categoría.'
      USING ERRCODE = '23514', CONSTRAINT = 't03_hito_categoria';
  END IF;
  RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER t03_hito_alta
  AFTER INSERT OR UPDATE ON hito
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW
  EXECUTE FUNCTION validar_hito_categoria();

CREATE CONSTRAINT TRIGGER t03_hito_categoria_cambio
  AFTER UPDATE ON hito_categoria
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW
  EXECUTE FUNCTION validar_hito_categoria();
