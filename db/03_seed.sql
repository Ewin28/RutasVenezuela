-- ============================================================================
-- RutasVenezuela · 03_seed.sql
-- Datos de prueba del esquema inicial: territorio, categorías, hitos,
-- clasificación, horarios y eventos.
--
-- Todo va en una sola transacción porque la restricción M03/R03 se valida en el
-- COMMIT: un hito con horarios se inserta primero con libre_acceso = false y sus
-- horarios en la misma transacción.
-- ============================================================================

SET client_encoding = 'UTF8';

BEGIN;

INSERT INTO estado (nombre_estado) VALUES
  ('Distrito Capital'),
  ('Falcón'),
  ('Miranda');

INSERT INTO municipio (nombre_municipio, nombre_estado) VALUES
  ('Libertador', 'Distrito Capital'),
  ('Miranda', 'Falcón');

INSERT INTO parroquia (nombre_parroquia, nombre_municipio, nombre_estado) VALUES
  ('Catedral',    'Libertador', 'Distrito Capital'),
  ('San José',    'Libertador', 'Distrito Capital'),
  ('Altagracia',  'Libertador', 'Distrito Capital'),
  ('La Candelaria', 'Libertador', 'Distrito Capital'),
  ('El Recreo',   'Libertador', 'Distrito Capital'),
  ('Antímano',    'Libertador', 'Distrito Capital'),
  ('San Gabriel', 'Miranda',    'Falcón');

INSERT INTO categoria (nombre_categoria, descripcion) VALUES
  ('Histórico',    'Sitios y edificaciones con valor histórico.'),
  ('Natural',      'Espacios naturales y áreas verdes.'),
  ('Museo',        'Museos y colecciones permanentes.'),
  ('Religioso',    'Templos, capillas y sitios de culto.'),
  ('Cultural',     'Espacios de actividad cultural.'),
  ('Arqueológico', 'Yacimientos y restos arqueológicos.');

-- Hitos de libre acceso: sin horarios.
INSERT INTO hito (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
                  estado_operativo, libre_acceso, latitud, longitud, elevacion) VALUES
  ('Plaza Bolívar', 'Catedral', 'Libertador', 'Distrito Capital',
   'disponible', true, 10.5061, -66.9147, 886),
  ('Panteón Nacional', 'Altagracia', 'Libertador', 'Distrito Capital',
   'disponible', true, 10.5128, -66.9074, 893),
  ('Parque Los Caobos', 'El Recreo', 'Libertador', 'Distrito Capital',
   'disponible', true, 10.4967, -66.8894, 900);

-- Hitos con horarios: libre_acceso = false.
INSERT INTO hito (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
                  estado_operativo, libre_acceso, latitud, longitud, elevacion) VALUES
  ('Teléfono Waraira', 'San José', 'Libertador', 'Distrito Capital',
   'en restauración', false, 10.5432, -66.9012, 2140),
  ('Casa Natal Bolívar', 'Catedral', 'Libertador', 'Distrito Capital',
   'disponible', false, 10.5058, -66.9152, 884),
  ('Jardín Botánico', 'El Recreo', 'Libertador', 'Distrito Capital',
   'clausurado temporalmente', false, 10.4889, -66.8839, 910),
  ('Museo de Bellas Artes', 'El Recreo', 'Libertador', 'Distrito Capital',
   'disponible', false, 10.4972, -66.8899, 902),
  ('Antigua Aduana de Coro', 'San Gabriel', 'Miranda', 'Falcón',
   'cerrado permanentemente', false, 11.4045, -69.6816, 24);

INSERT INTO hito_horario (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
                          dia, apertura, cierre) VALUES
  ('Teléfono Waraira', 'San José', 'Libertador', 'Distrito Capital',
   'lunes', '09:00', '17:00'),
  ('Casa Natal Bolívar', 'Catedral', 'Libertador', 'Distrito Capital',
   'martes', '10:00', '16:00'),
  ('Casa Natal Bolívar', 'Catedral', 'Libertador', 'Distrito Capital',
   'jueves', '10:00', '16:00'),
  ('Jardín Botánico', 'El Recreo', 'Libertador', 'Distrito Capital',
   'sábado', '08:00', '15:00'),
  ('Museo de Bellas Artes', 'El Recreo', 'Libertador', 'Distrito Capital',
   'miércoles', '10:00', '17:00'),
  ('Antigua Aduana de Coro', 'San Gabriel', 'Miranda', 'Falcón',
   'jueves', '09:00', '13:00');

INSERT INTO hito_categoria (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
                            nombre_categoria) VALUES
  ('Plaza Bolívar', 'Catedral', 'Libertador', 'Distrito Capital', 'Histórico'),
  ('Panteón Nacional', 'Altagracia', 'Libertador', 'Distrito Capital', 'Histórico'),
  ('Panteón Nacional', 'Altagracia', 'Libertador', 'Distrito Capital', 'Religioso'),
  ('Parque Los Caobos', 'El Recreo', 'Libertador', 'Distrito Capital', 'Natural'),
  ('Parque Los Caobos', 'El Recreo', 'Libertador', 'Distrito Capital', 'Cultural'),
  ('Teléfono Waraira', 'San José', 'Libertador', 'Distrito Capital', 'Natural'),
  ('Casa Natal Bolívar', 'Catedral', 'Libertador', 'Distrito Capital', 'Histórico'),
  ('Casa Natal Bolívar', 'Catedral', 'Libertador', 'Distrito Capital', 'Museo'),
  ('Jardín Botánico', 'El Recreo', 'Libertador', 'Distrito Capital', 'Natural'),
  ('Museo de Bellas Artes', 'El Recreo', 'Libertador', 'Distrito Capital', 'Museo'),
  ('Museo de Bellas Artes', 'El Recreo', 'Libertador', 'Distrito Capital', 'Cultural'),
  ('Antigua Aduana de Coro', 'San Gabriel', 'Miranda', 'Falcón', 'Arqueológico'),
  ('Antigua Aduana de Coro', 'San Gabriel', 'Miranda', 'Falcón', 'Histórico');

INSERT INTO evento (nombre_evento, nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
                    fecha_inicio, fecha_fin, descripcion) VALUES
  ('Noche de museos', 'Museo de Bellas Artes', 'El Recreo', 'Libertador', 'Distrito Capital',
   '2026-11-20', '2026-11-21', 'Apertura nocturna con visitas guiadas.'),
  ('Feria del cacao', 'Casa Natal Bolívar', 'Catedral', 'Libertador', 'Distrito Capital',
   '2026-12-05', '2026-12-07', 'Muestra de productores y talleres de cacao.');

COMMIT;
