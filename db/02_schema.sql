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
-- Puntos de participación (T01–T03), movilidad y actores ya están. Ruta,
-- Experiencia, Credencial, Incidencia y Evaluación llegan en las siguientes
-- iteraciones.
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
-- Patrimonio — punto de anclaje
-- ---------------------------------------------------------------------------

CREATE TABLE punto_anclaje (
  nombre_hito      varchar(80)   NOT NULL,
  nombre_parroquia varchar(60)   NOT NULL,
  nombre_municipio varchar(60)   NOT NULL,
  nombre_estado    varchar(60)   NOT NULL,
  codigo           varchar(40)   NOT NULL,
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
    PRIMARY KEY (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado, codigo),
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
  techo               boolean       NOT NULL DEFAULT false,
  iluminacion         boolean       NOT NULL DEFAULT false,
  taquilla            boolean       NOT NULL DEFAULT false,
  vigilancia          boolean       NOT NULL DEFAULT false,
  estacionamiento     boolean       NOT NULL DEFAULT false,
  bicicletas          boolean       NOT NULL DEFAULT false,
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
  nro_documento       varchar(30) NOT NULL,
  nombres             varchar(80) NOT NULL,
  apellidos           varchar(80) NOT NULL,
  pais_origen         varchar(60) NOT NULL,
  idioma_nativo       varchar(40) NOT NULL,
  telefono_emergencia varchar(30) NOT NULL,
  grupo_sanguineo     varchar(3)  NOT NULL,
  CONSTRAINT pk_visitante PRIMARY KEY (nro_documento),
  CONSTRAINT ck_visitante_documento CHECK (btrim(nro_documento) <> ''),
  CONSTRAINT ck_visitante_nombres CHECK (btrim(nombres) <> '' AND btrim(apellidos) <> ''),
  -- M46 / R46: grupo sanguíneo dentro del dominio.
  CONSTRAINT ck_visitante_grupo_sanguineo CHECK (
    grupo_sanguineo IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')
  )
);

CREATE TABLE visitante_accesibilidad (
  nro_documento varchar(30) NOT NULL,
  necesidad     varchar(60) NOT NULL,
  CONSTRAINT pk_visitante_accesibilidad PRIMARY KEY (nro_documento, necesidad),
  CONSTRAINT fk_visitante_accesibilidad_visitante
    FOREIGN KEY (nro_documento) REFERENCES visitante (nro_documento)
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
  nro_documento   varchar(30),
  rif_institucion varchar(20),
  CONSTRAINT pk_usuario PRIMARY KEY (id_usuario),
  CONSTRAINT fk_usuario_comercio
    FOREIGN KEY (rif_comercio) REFERENCES comercio (rif)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_usuario_guia
    FOREIGN KEY (id_guia) REFERENCES guia (id_guia)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_usuario_visitante
    FOREIGN KEY (nro_documento) REFERENCES visitante (nro_documento)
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
