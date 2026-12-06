-- ============================================================================
-- RutasVenezuela · 03_seed.sql
-- Datos de prueba: territorio, categorías, hitos, clasificación, horarios,
-- eventos, puntos de anclaje, movilidad y actores.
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
  ('Miranda', 'Falcón'),
  ('Chacao', 'Miranda');

INSERT INTO parroquia (nombre_parroquia, nombre_municipio, nombre_estado) VALUES
  ('Catedral',    'Libertador', 'Distrito Capital'),
  ('San José',    'Libertador', 'Distrito Capital'),
  ('Altagracia',  'Libertador', 'Distrito Capital'),
  ('La Candelaria', 'Libertador', 'Distrito Capital'),
  ('El Recreo',   'Libertador', 'Distrito Capital'),
  ('Antímano',    'Libertador', 'Distrito Capital'),
  ('San Gabriel', 'Miranda',    'Falcón'),
  ('Chacao',     'Chacao',     'Miranda');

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

-- Puntos de anclaje de realidad aumentada.
INSERT INTO punto_anclaje (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
                           codigo, id_recurso_3d, escala, radio_activacion,
                           latitud, longitud, altitud, azimut, inclinacion, rotacion) VALUES
  ('Plaza Bolívar', 'Catedral', 'Libertador', 'Distrito Capital',
   'PA-01', 'plaza-bolivar-v1', 1.500, 25.00, 10.5061, -66.9147, 886, 45, 10, 0),
  ('Panteón Nacional', 'Altagracia', 'Libertador', 'Distrito Capital',
   'PA-02', 'panteon-nacional-v1', 1.000, 15.00, 10.5128, -66.9074, 893, 180, 0, 90);

-- Vías y modos permitidos.
INSERT INTO via (codigo, nombre, tipo, condicion_terreno, desnivel, estado) VALUES
  ('V-001', 'Avenida Bolívar', 'avenida', 'asfalto', 12.50, 'operativa'),
  ('V-002', 'Calle Real de Sabana Grande', 'calle', 'asfalto', 8.00, 'cierre parcial'),
  ('V-003', 'Paseo Los Próceres', 'bulevar', 'concreto', 4.00, 'operativa'),
  ('V-004', 'Camino de la Colonia', 'caminera', 'tierra', 35.00, 'cierre total por mantenimiento'),
  ('V-005', 'Sendero Waraira Repano', 'sendero', 'tierra', 420.00, 'operativa');

INSERT INTO via_modo_permitido (codigo_via, modo) VALUES
  ('V-001', 'a pie'),
  ('V-001', 'transporte público'),
  ('V-001', 'vehículo particular'),
  ('V-002', 'a pie'),
  ('V-002', 'transporte público'),
  ('V-003', 'a pie'),
  ('V-003', 'bicicleta'),
  ('V-003', 'vehículo adaptado'),
  ('V-004', 'vehículo particular'),
  ('V-005', 'a pie'),
  ('V-005', 'bicicleta');

-- Paradas de transporte.
INSERT INTO parada (codigo_oficial, nombre, modalidad, tarifa, nivel_accesibilidad,
                    estado_operativo, frecuencia_min, aforo_max, apertura, cierre,
                    latitud, longitud, elevacion, codigo_via) VALUES
  ('P-001', 'Estación Bellas Artes', 'metro', 0.00, 3, 'activa', 5, 1200,
   '05:00', '23:00', 10.4978, -66.8890, 900, 'V-001'),
  ('P-002', 'Parada Sabana Grande', 'autobús urbano', 0.50, 2, 'activa', 10, 80,
   '06:00', '21:00', 10.4940, -66.8740, 890, 'V-002'),
  ('P-003', 'Estación Parque Carabobo', 'metro', 0.00, 3, 'en mantenimiento', 4, 900,
   '05:30', '22:30', 10.4970, -66.9000, 880, 'V-001'),
  ('P-004', 'Estación Teleférico Waraira', 'transporte por cable', 1.50, 2, 'activa', 15, 60,
   '08:00', '18:00', 10.5380, -66.8990, 1100, 'V-005'),
  ('P-005', 'Parada Camino de la Colonia', 'autobús urbano', 0.50, 1, 'fuera de servicio', 30, 40,
   '07:00', '17:00', 10.5200, -66.8600, 980, 'V-004');

-- Equipamiento de cada parada: atributo multivaluado con dominio cerrado.
INSERT INTO parada_equipamiento (codigo_oficial, equipamiento) VALUES
  ('P-001', 'techo'), ('P-001', 'iluminacion'), ('P-001', 'taquilla'),
  ('P-001', 'vigilancia'), ('P-001', 'bicicletas'),
  ('P-002', 'iluminacion'),
  ('P-003', 'techo'), ('P-003', 'iluminacion'), ('P-003', 'taquilla'),
  ('P-003', 'vigilancia'),
  ('P-004', 'techo'), ('P-004', 'taquilla'), ('P-004', 'vigilancia'),
  ('P-004', 'estacionamiento');

-- Paradas cercanas a hitos.
INSERT INTO parada_cercana_hito (codigo_oficial, nombre_hito, nombre_parroquia,
                                 nombre_municipio, nombre_estado) VALUES
  ('P-001', 'Museo de Bellas Artes', 'El Recreo', 'Libertador', 'Distrito Capital'),
  ('P-001', 'Parque Los Caobos', 'El Recreo', 'Libertador', 'Distrito Capital'),
  ('P-002', 'Museo de Bellas Artes', 'El Recreo', 'Libertador', 'Distrito Capital'),
  ('P-003', 'Plaza Bolívar', 'Catedral', 'Libertador', 'Distrito Capital'),
  ('P-004', 'Panteón Nacional', 'Altagracia', 'Libertador', 'Distrito Capital');

-- Actores: visitantes, guías, comercios, instituciones, validadores y cuentas.
INSERT INTO visitante (tipo_documento, nro_documento, nombres, apellidos, pais_origen, idioma_nativo,
                       telefono_emergencia, grupo_sanguineo) VALUES
  ('CEDULA', 'V-12345678', 'María',  'Fernández', 'Venezuela',     'español', '+58 412-5550101', 'O+'),
  ('CEDULA', 'V-23456789', 'Carlos', 'Rangel',    'Venezuela',     'español', '+58 414-5550202', 'A-'),
  ('CEDULA', 'E-8451236',  'Lucía',  'Gómez',     'Colombia',      'español', '+57 310-5550303', 'AB+'),
  ('PASAPORTE', '9988776', 'John',   'Smith',     'Estados Unidos', 'inglés', '+1 305-5550404',  'B+');

INSERT INTO visitante_accesibilidad (nro_documento, necesidad) VALUES
  ('V-12345678', 'silla de ruedas'),
  ('V-12345678', 'baja visión'),
  ('V-23456789', 'adulto mayor'),
  ('E-8451236',  'intérprete de lengua de señas'),
  ('P-9988776',  'movilidad reducida');

INSERT INTO guia (id_guia, rtn, licencia, acreditacion, tarifa_hora,
                  anios_trayectoria, zona_asignada) VALUES
  ('G-001', 'J-12345678-9', 'LIC-2024-001', 'Acreditación de turismo cultural',    12.50, 8, 'Centro Histórico'),
  ('G-002', 'J-23456789-1', 'LIC-2023-042', 'Acreditación de turismo de naturaleza', 15.00, 5, 'Waraira Repano'),
  ('G-003', 'J-34567890-2', 'LIC-2025-007', 'Acreditación de turismo patrimonial',   10.00, 2, 'Coro');

INSERT INTO guia_especialidad (id_guia, especialidad) VALUES
  ('G-001', 'historia'),
  ('G-001', 'arquitectura'),
  ('G-001', 'gastronomía'),
  ('G-002', 'senderismo'),
  ('G-003', 'patrimonio');

INSERT INTO guia_idioma (id_guia, idioma) VALUES
  ('G-001', 'español'),
  ('G-001', 'inglés'),
  ('G-002', 'español'),
  ('G-003', 'español'),
  ('G-003', 'francés');

INSERT INTO comercio (rif, razon_social, categoria_comercial, aforo,
                      permiso_sanitario, cuenta_bancaria, horario) VALUES
  ('J-41001010-1', 'Café del Panteón', 'gastronomía', 40, 'PS-2025-118',
   '0102-0000-1111-2222', 'lunes a sábado, 8:00 a 20:00'),
  ('J-41002020-2', 'Artesanía La Candelaria', 'artesanía', 25, 'PS-2025-204',
   '0102-0000-3333-4444', 'martes a domingo, 9:00 a 18:00'),
  ('J-41003030-3', 'Tienda Waraira', 'turismo', 60, 'PS-2024-087',
   '0102-0000-5555-6666', 'todos los días, 7:00 a 17:00');

INSERT INTO institucion (rif, denominacion, nivel_territorial,
                         funcionario_enlace, decreto_adscripcion) VALUES
  ('G-20012345-1', 'Alcaldía de Caracas', 'municipal', 'Ana Rojas', 'Decreto 045-2024'),
  ('G-20023456-2', 'Ministerio de Turismo', 'nacional', 'Luis Peraza', 'Decreto 012-2023'),
  ('G-20034567-3', 'Gobernación de Falcón', 'estadal', 'Marta Chirinos', 'Decreto 078-2025');

INSERT INTO validador (id_validador, tipo, rif_comercio, id_guia) VALUES
  ('VAL-001', 'COMERCIO', 'J-41001010-1', NULL),
  ('VAL-002', 'COMERCIO', 'J-41003030-3', NULL),
  ('VAL-003', 'GUIA', NULL, 'G-001'),
  ('VAL-004', 'GUIA', NULL, 'G-003');

-- La aplicación guarda el hash scrypt de la contraseña; todas las cuentas de ejemplo usan "demo1234".
INSERT INTO usuario (id_usuario, contrasena, tipo, rif_comercio, id_guia,
                     nro_documento, rif_institucion) VALUES
  ('USR-001', 'scrypt$3be848f94d7401d8a4e760e77e54e907$b28a0e16978b25db46c844d48dc06ef89c655390f951be040d72dbb357748a03a629c33552dbb4d24960d475888540d62e90cdc9e6cd78c76e97fbd674eaa58a',
   'VISITANTE', NULL, NULL, 'V-12345678', NULL),
  ('USR-002', 'scrypt$3be848f94d7401d8a4e760e77e54e907$b28a0e16978b25db46c844d48dc06ef89c655390f951be040d72dbb357748a03a629c33552dbb4d24960d475888540d62e90cdc9e6cd78c76e97fbd674eaa58a',
   'VISITANTE', NULL, NULL, 'P-9988776', NULL),
  ('USR-003', 'scrypt$3be848f94d7401d8a4e760e77e54e907$b28a0e16978b25db46c844d48dc06ef89c655390f951be040d72dbb357748a03a629c33552dbb4d24960d475888540d62e90cdc9e6cd78c76e97fbd674eaa58a',
   'GUIA', NULL, 'G-001', NULL, NULL),
  ('USR-004', 'scrypt$3be848f94d7401d8a4e760e77e54e907$b28a0e16978b25db46c844d48dc06ef89c655390f951be040d72dbb357748a03a629c33552dbb4d24960d475888540d62e90cdc9e6cd78c76e97fbd674eaa58a',
   'GUIA', NULL, 'G-002', NULL, NULL),
  ('USR-005', 'scrypt$3be848f94d7401d8a4e760e77e54e907$b28a0e16978b25db46c844d48dc06ef89c655390f951be040d72dbb357748a03a629c33552dbb4d24960d475888540d62e90cdc9e6cd78c76e97fbd674eaa58a',
   'COMERCIO', 'J-41001010-1', NULL, NULL, NULL),
  ('USR-006', 'scrypt$3be848f94d7401d8a4e760e77e54e907$b28a0e16978b25db46c844d48dc06ef89c655390f951be040d72dbb357748a03a629c33552dbb4d24960d475888540d62e90cdc9e6cd78c76e97fbd674eaa58a',
   'COMERCIO', 'J-41003030-3', NULL, NULL, NULL),
  ('USR-007', 'scrypt$3be848f94d7401d8a4e760e77e54e907$b28a0e16978b25db46c844d48dc06ef89c655390f951be040d72dbb357748a03a629c33552dbb4d24960d475888540d62e90cdc9e6cd78c76e97fbd674eaa58a',
   'INSTITUCION', NULL, NULL, NULL, 'G-20012345-1'),
  ('USR-008', 'scrypt$3be848f94d7401d8a4e760e77e54e907$b28a0e16978b25db46c844d48dc06ef89c655390f951be040d72dbb357748a03a629c33552dbb4d24960d475888540d62e90cdc9e6cd78c76e97fbd674eaa58a',
   'INSTITUCION', NULL, NULL, NULL, 'G-20023456-2'),
  ('USR-009', 'scrypt$3be848f94d7401d8a4e760e77e54e907$b28a0e16978b25db46c844d48dc06ef89c655390f951be040d72dbb357748a03a629c33552dbb4d24960d475888540d62e90cdc9e6cd78c76e97fbd674eaa58a',
   'VISITANTE', NULL, NULL, 'V-23456789', NULL);

-- Rutas e itinerarios de demostración.
INSERT INTO ruta (nombre_ruta, municipio_ruta, estado_ruta, tipo,
                  duracion_estimada, mejor_horario_inicio, nivel_dificultad, nro_documento) VALUES
  ('Centro Histórico de Caracas', 'Libertador', 'Distrito Capital', 'Fija', 90, '09:00', 'Baja', NULL),
  ('Bellas Artes y Los Caobos', 'Libertador', 'Distrito Capital', 'Fija', 100, '10:00', 'Baja', NULL),
  ('Un paseo por Bellas Artes', 'Libertador', 'Distrito Capital', 'Dinámica', 60, '10:30', 'Baja', 'V-12345678');

INSERT INTO ruta_categoria VALUES
  ('Centro Histórico de Caracas', 'Libertador', 'Distrito Capital', 'Histórico'),
  ('Bellas Artes y Los Caobos', 'Libertador', 'Distrito Capital', 'Cultural'),
  ('Bellas Artes y Los Caobos', 'Libertador', 'Distrito Capital', 'Natural'),
  ('Un paseo por Bellas Artes', 'Libertador', 'Distrito Capital', 'Museo');

INSERT INTO ruta_via VALUES
  ('Centro Histórico de Caracas', 'Libertador', 'Distrito Capital', 'V-001'),
  ('Bellas Artes y Los Caobos', 'Libertador', 'Distrito Capital', 'V-001'),
  ('Un paseo por Bellas Artes', 'Libertador', 'Distrito Capital', 'V-001');

INSERT INTO ruta_guia VALUES
  ('Centro Histórico de Caracas', 'Libertador', 'Distrito Capital', 'G-001'),
  ('Bellas Artes y Los Caobos', 'Libertador', 'Distrito Capital', 'G-001');

INSERT INTO dinamica_preferencia_transporte VALUES
  ('Un paseo por Bellas Artes', 'Libertador', 'Distrito Capital', 'a pie');

CALL reemplazar_itinerario('Centro Histórico de Caracas', 'Libertador', 'Distrito Capital', '[
  {"hito":["Plaza Bolívar","Catedral","Libertador","Distrito Capital"]},
  {"hito":["Casa Natal Bolívar","Catedral","Libertador","Distrito Capital"]},
  {"hito":["Panteón Nacional","Altagracia","Libertador","Distrito Capital"]}
]');
CALL reemplazar_itinerario('Bellas Artes y Los Caobos', 'Libertador', 'Distrito Capital', '[
  {"parada":"P-001"},
  {"hito":["Museo de Bellas Artes","El Recreo","Libertador","Distrito Capital"]},
  {"hito":["Parque Los Caobos","El Recreo","Libertador","Distrito Capital"]}
]');
CALL reemplazar_itinerario('Un paseo por Bellas Artes', 'Libertador', 'Distrito Capital', '[
  {"hito":["Parque Los Caobos","El Recreo","Libertador","Distrito Capital"]},
  {"parada":"P-001"},
  {"hito":["Museo de Bellas Artes","El Recreo","Libertador","Distrito Capital"]}
]');

-- El ejemplo de canje puede probarse hoy en el hito de libre acceso.
INSERT INTO experiencia
  (titulo, fecha_activacion, fecha_vencimiento, descripcion, precio_total, cupo_max,
   porcentaje_descuento, codigo_promocional, rif_comercio, id_guia, nombre_ruta, municipio_ruta, estado_ruta)
VALUES
  ('Paseo patrimonial por Caracas',
   (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas')::date - 30,
   (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas')::date + 90,
   'Visita guiada por la Plaza Bolívar y el Panteón Nacional.', 450, 8, 10,
   'CASCO-10', 'J-41001010-1', 'G-001', 'Centro Histórico de Caracas', 'Libertador', 'Distrito Capital'),
  ('Arte y naturaleza en Los Caobos',
   (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas')::date - 10,
   (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas')::date + 45,
   'Paseo guiado entre el museo y el parque.', 320, 6, 5,
   'CAOBOS-5', 'J-41002020-2', 'G-001', 'Bellas Artes y Los Caobos', 'Libertador', 'Distrito Capital');

INSERT INTO experiencia_incluye_hito
SELECT e.id_experiencia, p.nombre_hito, p.nombre_parroquia, p.nombre_municipio, p.nombre_estado
FROM experiencia e JOIN ruta_punto p
  USING (nombre_ruta, municipio_ruta, estado_ruta)
WHERE p.nombre_hito IN ('Plaza Bolívar', 'Panteón Nacional', 'Museo de Bellas Artes', 'Parque Los Caobos');

INSERT INTO credencial (codigo, fecha_hora_visita, monto, cantidad_beneficiarios, nro_documento,
  nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado, id_experiencia)
SELECT datos.codigo, (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas')::date + datos.dia + time '10:00',
  datos.monto, datos.cantidad, datos.documento,
  'Plaza Bolívar', 'Catedral', 'Libertador', 'Distrito Capital', e.id_experiencia
FROM experiencia e CROSS JOIN (VALUES
  ('CR-DEMO-01',  0, 450, 2, 'V-12345678'),
  ('CR-DEMO-02', -2, 225, 1, 'V-23456789'),
  ('CR-DEMO-03', -1, 450, 2, 'P-9988776'),
  ('CR-DEMO-04',  3, 225, 1, 'V-12345678')
) AS datos(codigo, dia, monto, cantidad, documento)
WHERE e.titulo = 'Paseo patrimonial por Caracas';

UPDATE credencial SET estado = 'Canjeado', id_validador = 'VAL-001',
  fecha_hora_canje = fecha_hora_visita WHERE codigo = 'CR-DEMO-02';
UPDATE credencial SET estado = 'Cancelado' WHERE codigo = 'CR-DEMO-04';

-- Incidencias y actividad verificable, con fechas relativas al día de la demo.
INSERT INTO incidencia (id_usuario_reporta, nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
  narrativa, severidad, fecha_hora_deteccion, fecha_estimada_resolucion)
VALUES ('USR-001', 'Plaza Bolívar', 'Catedral', 'Libertador', 'Distrito Capital',
  'Una luminaria está apagada en el acceso norte.', 'Bajo',
  (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas') - interval '2 hours',
  (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas') + interval '2 days');

INSERT INTO incidencia (id_usuario_reporta, codigo_via, narrativa, severidad,
  fecha_hora_deteccion, fecha_estimada_resolucion)
VALUES
  ('USR-007', 'V-001', 'Reducción temporal de un carril por mantenimiento.', 'Medio',
   (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas') - interval '1 day',
   (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas') + interval '3 days'),
  ('USR-008', 'V-002', 'Retiro de señalización provisional.', 'Bajo',
   (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas') - interval '2 days',
   (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas') + interval '1 day');
CALL gestionar_incidencia(3, 'cerrar', 'G-20023456-2', NULL, NULL, NULL);

INSERT INTO recorrido (nro_documento, fecha_hora, nombre_ruta, municipio_ruta, estado_ruta, fecha_completado)
VALUES ('V-12345678', date_trunc('second', CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas') - interval '2 days',
  'Centro Histórico de Caracas', 'Libertador', 'Distrito Capital',
  (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas') - interval '2 days' + interval '90 minutes');

INSERT INTO visita (nro_documento, nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado, fecha_hora)
VALUES ('V-23456789', 'Museo de Bellas Artes', 'El Recreo', 'Libertador', 'Distrito Capital',
  date_trunc('second', CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas') - interval '1 day');

INSERT INTO evaluacion (nro_documento, nombre_ruta, municipio_ruta, estado_ruta, calificacion, indice_seguridad, opinion)
VALUES ('V-12345678', 'Centro Histórico de Caracas', 'Libertador', 'Distrito Capital', 5, 4,
  'Recorrido claro, con paradas de interés histórico.');

INSERT INTO evaluacion (nro_documento, nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
  calificacion, indice_seguridad, opinion)
VALUES ('V-23456789', 'Museo de Bellas Artes', 'El Recreo', 'Libertador', 'Distrito Capital', 4, 5,
  'La visita al museo fue agradable.');

-- Ejemplo de bitácora de demostración, sin credenciales en claro.
INSERT INTO intento_verificacion_credencial (huella, resultado) VALUES (repeat('0',64), 'Formato inválido');

-- Un recorrido guiado de demostración, con la primera visita registrada.
INSERT INTO recorrido (nro_documento, fecha_hora, nombre_ruta, municipio_ruta, estado_ruta,
  minutos_verificacion, operador_inicio)
VALUES ('V-23456789', '2000-01-01 10:00:00', 'Centro Histórico de Caracas',
  'Libertador', 'Distrito Capital', 90, 'USR-003');

INSERT INTO recorrido_hito (nro_documento, inicio, orden, nombre_hito, nombre_parroquia,
  nombre_municipio, nombre_estado, marcado_en, marcado_por)
SELECT 'V-23456789', '2000-01-01 10:00:00', orden, nombre_hito, nombre_parroquia,
  nombre_municipio, nombre_estado,
  CASE WHEN orden = 1 THEN timestamp '2000-01-01 10:15:00' END,
  CASE WHEN orden = 1 THEN 'USR-003' END
FROM ruta_punto WHERE (nombre_ruta, municipio_ruta, estado_ruta) =
  ('Centro Histórico de Caracas', 'Libertador', 'Distrito Capital') AND nombre_hito IS NOT NULL;

-- ============================================================================
-- Volumen adicional de prueba: cinco estados con sus municipios, parroquias,
-- hitos, horarios, vías, paradas y rutas fijas. Los nombres evitan las claves
-- que usan las pruebas de API y los horarios caen en viernes y domingo para no
-- alterar las consultas de disponibilidad por día.
-- ============================================================================

INSERT INTO estado (nombre_estado) VALUES
  ('Lara'),
  ('Mérida'),
  ('Bolívar'),
  ('Táchira'),
  ('Zulia');

INSERT INTO municipio (nombre_municipio, nombre_estado) VALUES
  ('Iribarren',       'Lara'),
  ('Rangel',          'Mérida'),
  ('Heres',           'Bolívar'),
  ('San Cristóbal',   'Táchira'),
  ('Maracaibo',       'Zulia');

INSERT INTO parroquia (nombre_parroquia, nombre_municipio, nombre_estado) VALUES
  ('Santa Rosa',           'Iribarren',     'Lara'),
  ('Juan de Villegas',     'Iribarren',     'Lara'),
  ('Mucuchíes',            'Rangel',        'Mérida'),
  ('San Rafael',           'Rangel',        'Mérida'),
  ('San Isidro',           'Heres',         'Bolívar'),
  ('La Sabanita',          'Heres',         'Bolívar'),
  ('San Juan Bautista',    'San Cristóbal', 'Táchira'),
  ('La Concordia',         'San Cristóbal', 'Táchira'),
  ('Santa Lucía',          'Maracaibo',     'Zulia'),
  ('Olegario Villalobos',  'Maracaibo',     'Zulia');

-- Hitos con horarios: libre_acceso = false y sus horarios en la misma transacción.
INSERT INTO hito (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
                  estado_operativo, libre_acceso, latitud, longitud, elevacion) VALUES
  ('Monumento a la Divina Pastora', 'Santa Rosa', 'Iribarren', 'Lara',
   'disponible', false, 10.133300, -69.316700, 590),
  ('Museo de Barquisimeto', 'Juan de Villegas', 'Iribarren', 'Lara',
   'disponible', false, 10.064700, -69.316900, 566),
  ('Laguna de Mucuchíes', 'Mucuchíes', 'Rangel', 'Mérida',
   'disponible', false, 8.916700, -70.933300, 2980),
  ('Iglesia de San Rafael de Mucuchíes', 'San Rafael', 'Rangel', 'Mérida',
   'disponible', false, 8.900000, -70.950000, 2950),
  ('Puente de Angostura', 'San Isidro', 'Heres', 'Bolívar',
   'disponible', false, 8.183300, -63.550000, 40),
  ('Casa del Correo del Orinoco', 'La Sabanita', 'Heres', 'Bolívar',
   'disponible', false, 8.150000, -63.533300, 35),
  ('Iglesia de San Juan Bautista', 'San Juan Bautista', 'San Cristóbal', 'Táchira',
   'disponible', false, 7.766900, -72.225000, 860),
  ('Mirador del Tamá', 'La Concordia', 'San Cristóbal', 'Táchira',
   'disponible', false, 7.600000, -72.400000, 1200),
  ('Barrio de Santa Lucía', 'Santa Lucía', 'Maracaibo', 'Zulia',
   'disponible', false, 10.650000, -71.600000, 20),
  ('Museo de Arte Contemporáneo del Zulia', 'Olegario Villalobos', 'Maracaibo', 'Zulia',
   'disponible', false, 10.666700, -71.616700, 25);

INSERT INTO hito_horario (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
                          dia, apertura, cierre) VALUES
  ('Monumento a la Divina Pastora', 'Santa Rosa', 'Iribarren', 'Lara', 'viernes', '09:00', '17:00'),
  ('Monumento a la Divina Pastora', 'Santa Rosa', 'Iribarren', 'Lara', 'domingo', '09:00', '17:00'),
  ('Museo de Barquisimeto', 'Juan de Villegas', 'Iribarren', 'Lara', 'viernes', '09:00', '16:00'),
  ('Museo de Barquisimeto', 'Juan de Villegas', 'Iribarren', 'Lara', 'domingo', '09:00', '16:00'),
  ('Laguna de Mucuchíes', 'Mucuchíes', 'Rangel', 'Mérida', 'viernes', '08:00', '15:00'),
  ('Laguna de Mucuchíes', 'Mucuchíes', 'Rangel', 'Mérida', 'domingo', '08:00', '15:00'),
  ('Iglesia de San Rafael de Mucuchíes', 'San Rafael', 'Rangel', 'Mérida', 'viernes', '08:00', '14:00'),
  ('Iglesia de San Rafael de Mucuchíes', 'San Rafael', 'Rangel', 'Mérida', 'domingo', '08:00', '14:00'),
  ('Puente de Angostura', 'San Isidro', 'Heres', 'Bolívar', 'viernes', '07:00', '18:00'),
  ('Puente de Angostura', 'San Isidro', 'Heres', 'Bolívar', 'domingo', '07:00', '18:00'),
  ('Casa del Correo del Orinoco', 'La Sabanita', 'Heres', 'Bolívar', 'viernes', '09:00', '15:00'),
  ('Casa del Correo del Orinoco', 'La Sabanita', 'Heres', 'Bolívar', 'domingo', '09:00', '15:00'),
  ('Iglesia de San Juan Bautista', 'San Juan Bautista', 'San Cristóbal', 'Táchira', 'viernes', '08:00', '16:00'),
  ('Iglesia de San Juan Bautista', 'San Juan Bautista', 'San Cristóbal', 'Táchira', 'domingo', '08:00', '16:00'),
  ('Mirador del Tamá', 'La Concordia', 'San Cristóbal', 'Táchira', 'viernes', '07:00', '17:00'),
  ('Mirador del Tamá', 'La Concordia', 'San Cristóbal', 'Táchira', 'domingo', '07:00', '17:00'),
  ('Barrio de Santa Lucía', 'Santa Lucía', 'Maracaibo', 'Zulia', 'viernes', '09:00', '18:00'),
  ('Barrio de Santa Lucía', 'Santa Lucía', 'Maracaibo', 'Zulia', 'domingo', '09:00', '18:00'),
  ('Museo de Arte Contemporáneo del Zulia', 'Olegario Villalobos', 'Maracaibo', 'Zulia', 'viernes', '10:00', '17:00'),
  ('Museo de Arte Contemporáneo del Zulia', 'Olegario Villalobos', 'Maracaibo', 'Zulia', 'domingo', '10:00', '17:00');

-- T03: todo hito pertenece al menos a una categoría.
INSERT INTO hito_categoria (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
                            nombre_categoria) VALUES
  ('Monumento a la Divina Pastora', 'Santa Rosa', 'Iribarren', 'Lara', 'Religioso'),
  ('Monumento a la Divina Pastora', 'Santa Rosa', 'Iribarren', 'Lara', 'Cultural'),
  ('Museo de Barquisimeto', 'Juan de Villegas', 'Iribarren', 'Lara', 'Museo'),
  ('Museo de Barquisimeto', 'Juan de Villegas', 'Iribarren', 'Lara', 'Cultural'),
  ('Laguna de Mucuchíes', 'Mucuchíes', 'Rangel', 'Mérida', 'Cultural'),
  ('Iglesia de San Rafael de Mucuchíes', 'San Rafael', 'Rangel', 'Mérida', 'Religioso'),
  ('Puente de Angostura', 'San Isidro', 'Heres', 'Bolívar', 'Cultural'),
  ('Casa del Correo del Orinoco', 'La Sabanita', 'Heres', 'Bolívar', 'Museo'),
  ('Casa del Correo del Orinoco', 'La Sabanita', 'Heres', 'Bolívar', 'Cultural'),
  ('Iglesia de San Juan Bautista', 'San Juan Bautista', 'San Cristóbal', 'Táchira', 'Religioso'),
  ('Mirador del Tamá', 'La Concordia', 'San Cristóbal', 'Táchira', 'Cultural'),
  ('Barrio de Santa Lucía', 'Santa Lucía', 'Maracaibo', 'Zulia', 'Cultural'),
  ('Museo de Arte Contemporáneo del Zulia', 'Olegario Villalobos', 'Maracaibo', 'Zulia', 'Museo'),
  ('Museo de Arte Contemporáneo del Zulia', 'Olegario Villalobos', 'Maracaibo', 'Zulia', 'Cultural');

INSERT INTO evento (nombre_evento, nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
                    fecha_inicio, fecha_fin, descripcion) VALUES
  ('Procesión de la Divina Pastora', 'Monumento a la Divina Pastora', 'Santa Rosa', 'Iribarren', 'Lara',
   '2027-01-14', '2027-01-15', 'Celebración religiosa con recorrido por la avenida principal.'),
  ('Encuentro de arte zuliano', 'Museo de Arte Contemporáneo del Zulia', 'Olegario Villalobos', 'Maracaibo', 'Zulia',
   '2027-02-20', '2027-02-22', 'Muestra colectiva de artistas de la región.');

INSERT INTO punto_anclaje (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
                           codigo, id_recurso_3d, escala, radio_activacion,
                           latitud, longitud, altitud, azimut, inclinacion, rotacion) VALUES
  ('Monumento a la Divina Pastora', 'Santa Rosa', 'Iribarren', 'Lara',
   'PA-03', 'divina-pastora-v1', 2.000, 30.00, 10.133300, -69.316700, 590, 90, 5, 0),
  ('Puente de Angostura', 'San Isidro', 'Heres', 'Bolívar',
   'PA-04', 'puente-angostura-v1', 3.000, 60.00, 8.183300, -63.550000, 40, 0, 0, 45);

INSERT INTO via (codigo, nombre, tipo, condicion_terreno, desnivel, estado) VALUES
  ('V-006', 'Avenida Lara',          'avenida',  'asfalto',  6.00, 'operativa'),
  ('V-007', 'Carretera Trasandina',  'caminera', 'tierra',  85.00, 'operativa'),
  ('V-008', 'Paseo del Orinoco',     'bulevar',  'concreto', 3.00, 'operativa'),
  ('V-009', 'Avenida del Lago',      'avenida',  'asfalto',  5.00, 'cierre parcial');

INSERT INTO via_modo_permitido (codigo_via, modo) VALUES
  ('V-006', 'a pie'),
  ('V-006', 'transporte público'),
  ('V-007', 'a pie'),
  ('V-007', 'vehículo particular'),
  ('V-008', 'a pie'),
  ('V-008', 'bicicleta'),
  ('V-009', 'transporte público'),
  ('V-009', 'vehículo particular');

INSERT INTO parada (codigo_oficial, nombre, modalidad, tarifa, nivel_accesibilidad,
                    estado_operativo, frecuencia_min, aforo_max, apertura, cierre,
                    latitud, longitud, elevacion, codigo_via) VALUES
  ('P-006', 'Parada Santa Rosa', 'autobús urbano', 0.50, 2, 'activa', 12, 60,
   '06:00', '20:00', 10.133300, -69.316700, 590, 'V-006'),
  ('P-007', 'Parada Mucuchíes', 'autobús urbano', 1.00, 1, 'activa', 30, 40,
   '07:00', '18:00', 8.916700, -70.933300, 2980, 'V-007'),
  ('P-008', 'Parada Puente de Angostura', 'autobús urbano', 0.75, 2, 'activa', 20, 50,
   '06:00', '19:00', 8.183300, -63.550000, 40, 'V-008'),
  ('P-009', 'Parada Maracaibo Centro', 'autobús urbano', 0.60, 3, 'activa', 8, 120,
   '05:30', '22:00', 10.650000, -71.600000, 20, 'V-009');

INSERT INTO parada_equipamiento (codigo_oficial, equipamiento) VALUES
  ('P-006', 'techo'), ('P-006', 'iluminacion'),
  ('P-007', 'techo'),
  ('P-008', 'iluminacion'), ('P-008', 'vigilancia'),
  ('P-009', 'techo'), ('P-009', 'iluminacion'), ('P-009', 'taquilla');

INSERT INTO parada_cercana_hito (codigo_oficial, nombre_hito, nombre_parroquia,
                                 nombre_municipio, nombre_estado) VALUES
  ('P-006', 'Monumento a la Divina Pastora', 'Santa Rosa', 'Iribarren', 'Lara'),
  ('P-007', 'Laguna de Mucuchíes', 'Mucuchíes', 'Rangel', 'Mérida'),
  ('P-008', 'Puente de Angostura', 'San Isidro', 'Heres', 'Bolívar'),
  ('P-009', 'Barrio de Santa Lucía', 'Santa Lucía', 'Maracaibo', 'Zulia');

INSERT INTO ruta (nombre_ruta, municipio_ruta, estado_ruta, tipo,
                  duracion_estimada, mejor_horario_inicio, nivel_dificultad, nro_documento) VALUES
  ('Ruta de la Divina Pastora', 'Iribarren', 'Lara', 'Fija', 120, '08:00', 'Baja', NULL),
  ('Ruta de los Andes de Mérida', 'Rangel', 'Mérida', 'Fija', 180, '07:00', 'Media', NULL),
  ('Ruta del Puente de Angostura', 'Heres', 'Bolívar', 'Fija', 90, '09:00', 'Baja', NULL),
  ('Ruta de Santa Lucía y el MACZUL', 'Maracaibo', 'Zulia', 'Fija', 100, '09:30', 'Baja', NULL);

INSERT INTO ruta_categoria VALUES
  ('Ruta de la Divina Pastora', 'Iribarren', 'Lara', 'Religioso'),
  ('Ruta de la Divina Pastora', 'Iribarren', 'Lara', 'Cultural'),
  ('Ruta de los Andes de Mérida', 'Rangel', 'Mérida', 'Cultural'),
  ('Ruta de los Andes de Mérida', 'Rangel', 'Mérida', 'Religioso'),
  ('Ruta del Puente de Angostura', 'Heres', 'Bolívar', 'Cultural'),
  ('Ruta del Puente de Angostura', 'Heres', 'Bolívar', 'Museo'),
  ('Ruta de Santa Lucía y el MACZUL', 'Maracaibo', 'Zulia', 'Cultural'),
  ('Ruta de Santa Lucía y el MACZUL', 'Maracaibo', 'Zulia', 'Museo');

INSERT INTO ruta_via VALUES
  ('Ruta de la Divina Pastora', 'Iribarren', 'Lara', 'V-006'),
  ('Ruta de los Andes de Mérida', 'Rangel', 'Mérida', 'V-007'),
  ('Ruta del Puente de Angostura', 'Heres', 'Bolívar', 'V-008'),
  ('Ruta de Santa Lucía y el MACZUL', 'Maracaibo', 'Zulia', 'V-009');

INSERT INTO ruta_guia VALUES
  ('Ruta de la Divina Pastora', 'Iribarren', 'Lara', 'G-003'),
  ('Ruta de los Andes de Mérida', 'Rangel', 'Mérida', 'G-002'),
  ('Ruta del Puente de Angostura', 'Heres', 'Bolívar', 'G-003'),
  ('Ruta de Santa Lucía y el MACZUL', 'Maracaibo', 'Zulia', 'G-003');

CALL reemplazar_itinerario('Ruta de la Divina Pastora', 'Iribarren', 'Lara', '[
  {"hito":["Monumento a la Divina Pastora","Santa Rosa","Iribarren","Lara"]},
  {"parada":"P-006"},
  {"hito":["Museo de Barquisimeto","Juan de Villegas","Iribarren","Lara"]}
]');
CALL reemplazar_itinerario('Ruta de los Andes de Mérida', 'Rangel', 'Mérida', '[
  {"hito":["Laguna de Mucuchíes","Mucuchíes","Rangel","Mérida"]},
  {"parada":"P-007"},
  {"hito":["Iglesia de San Rafael de Mucuchíes","San Rafael","Rangel","Mérida"]}
]');
CALL reemplazar_itinerario('Ruta del Puente de Angostura', 'Heres', 'Bolívar', '[
  {"hito":["Puente de Angostura","San Isidro","Heres","Bolívar"]},
  {"parada":"P-008"},
  {"hito":["Casa del Correo del Orinoco","La Sabanita","Heres","Bolívar"]}
]');
CALL reemplazar_itinerario('Ruta de Santa Lucía y el MACZUL', 'Maracaibo', 'Zulia', '[
  {"hito":["Barrio de Santa Lucía","Santa Lucía","Maracaibo","Zulia"]},
  {"parada":"P-009"},
  {"hito":["Museo de Arte Contemporáneo del Zulia","Olegario Villalobos","Maracaibo","Zulia"]}
]');

COMMIT;
