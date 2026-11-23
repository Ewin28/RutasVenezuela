-- ============================================================================
-- RutasVenezuela · 02_schema.sql
-- Esquema inicial: territorio (Estado, Municipio, Parroquia) y patrimonio
-- (Categoría, Hito, Hito_Categoría, Hito_Horario, Evento).
--
-- Los nombres de tablas, columnas y claves siguen el modelo relacional del
-- documento "Restricciones del ERE y Modelo Relacional" (v7), secciones T01–T03,
-- M01–M08 y R01–R08. Cada CHECK y trigger cita el identificador que implementa.
--
-- Puntos de participación (T01, T02, T03) y el resto de las entidades
-- (Vía, Parada, Ruta, Experiencia, Credencial, Incidencia, Evaluación, Actores)
-- llegan en las siguientes iteraciones.
-- ============================================================================

SET client_encoding = 'UTF8';

-- ---------------------------------------------------------------------------
-- Territorio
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
