/**
 * db:check — valida db/01_drop.sql, db/02_schema.sql, db/03_seed.sql y
 * db/04_seguridad.sql contra PostgreSQL real compilado a WebAssembly (PGlite),
 * sin necesidad de un servidor.
 *
 * Aplica los scripts en orden y comprueba que las restricciones del catálogo
 * rechacen los datos inválidos y acepten los válidos. Sirve como red de
 * seguridad mientras no haya un PostgreSQL instalado y como base de las pruebas
 * de triggers de la Fase 4.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const scripts = ["01_drop.sql", "02_schema.sql", "03_seed.sql", "04_seguridad.sql"];

const db = await new PGlite();
const results = [];

function pass(name) {
  results.push({ name, ok: true });
}

function fail(name, message) {
  results.push({ name, ok: false, message });
}

async function expectError(name, sql, expectedFragment) {
  try {
    await db.exec(sql);
    fail(name, "se esperaba un error y la sentencia se ejecutó sin problema");
  } catch (error) {
    const message = String(error?.message ?? error);
    const constraint = String(error?.constraint ?? "");
    if (
      expectedFragment &&
      !message.includes(expectedFragment) &&
      !constraint.includes(expectedFragment)
    ) {
      fail(name, `error inesperado: ${message}`);
    } else {
      pass(name);
    }
  } finally {
    await db.exec("ROLLBACK").catch(() => {});
  }
}

async function expectCount(name, sql, expected) {
  const result = await db.query(sql);
  const value = Number(Object.values(result.rows[0] ?? {})[0]);
  if (value === expected) pass(name);
  else fail(name, `se esperaban ${expected} y se obtuvieron ${value}`);
}

// Ejecuta una sentencia con el rol indicado. La transacción se revierte siempre:
// así una comprobación que espera un rechazo tampoco deja datos ni privilegios.
async function asRole(role, sql) {
  await db.exec(`BEGIN; SET ROLE ${role}; ${sql}; ROLLBACK`);
}

async function expectAllowedAs(name, role, sql) {
  try {
    await asRole(role, sql);
    pass(name);
  } catch (error) {
    fail(name, `se esperaba permiso y falló: ${error?.message ?? error}`);
  } finally {
    await db.exec("ROLLBACK").catch(() => {});
    await db.exec("RESET ROLE").catch(() => {});
  }
}

async function expectDeniedAs(name, role, sql, expectedFragment = "permission denied") {
  try {
    await asRole(role, sql);
    fail(name, "se esperaba un rechazo de permisos y la sentencia se ejecutó");
  } catch (error) {
    const message = String(error?.message ?? error);
    if (message.includes(expectedFragment)) pass(name);
    else fail(name, `rechazo inesperado: ${message}`);
  } finally {
    await db.exec("ROLLBACK").catch(() => {});
    await db.exec("RESET ROLE").catch(() => {});
  }
}

for (const file of scripts) {
  const sql = await readFile(path.join(root, "db", file), "utf8");
  await db.exec(sql);
}
pass(`scripts aplicados en orden (${scripts.join(", ")})`);

const { rows: tablasSemilla } = await db.query(
  "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename",
);
const tablasVacias = [];
for (const { tablename } of tablasSemilla) {
  const tabla = '"' + tablename.replaceAll('"', '""') + '"';
  const { rows } = await db.query(`SELECT EXISTS (SELECT FROM public.${tabla}) AS tiene_datos`);
  if (!rows[0].tiene_datos) tablasVacias.push(tablename);
}
const coberturaSemilla = "semilla: todas las tablas tienen datos de prueba";
if (tablasVacias.length) fail(coberturaSemilla, `faltan filas en ${tablasVacias.join(", ")}`);
else pass(coberturaSemilla);

await expectCount("semilla: 18 hitos", "SELECT count(*) FROM hito", 18);
await expectCount("semilla: 6 categorías", "SELECT count(*) FROM categoria", 6);
await expectCount("semilla: 26 horarios", "SELECT count(*) FROM hito_horario", 26);
await expectCount("semilla: 27 clasificaciones", "SELECT count(*) FROM hito_categoria", 27);await expectCount("semilla: 4 eventos", "SELECT count(*) FROM evento", 4);
await expectCount("semilla: 4 puntos de anclaje", "SELECT count(*) FROM punto_anclaje", 4);
await expectCount("semilla: 9 vías", "SELECT count(*) FROM via", 9);
await expectCount("semilla: 19 modos permitidos", "SELECT count(*) FROM via_modo_permitido", 19);
await expectCount("semilla: 9 paradas", "SELECT count(*) FROM parada", 9);
await expectCount("semilla: 9 paradas cercanas", "SELECT count(*) FROM parada_cercana_hito", 9);

await expectCount(
  "M03: los hitos con horarios no son de libre acceso",
  `SELECT count(*) FROM hito h
    WHERE h.libre_acceso = false
      AND NOT EXISTS (
        SELECT 1 FROM hito_horario hh
         WHERE (hh.nombre_hito, hh.nombre_parroquia, hh.nombre_municipio, hh.nombre_estado)
             = (h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado)
      )`,
  0,
);

await expectError(
  "M01: latitud fuera de rango",
  `BEGIN;
   INSERT INTO hito (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
                     estado_operativo, libre_acceso, latitud, longitud)
   VALUES ('Hito inválido', 'Catedral', 'Libertador', 'Distrito Capital',
           'disponible', true, 120, -66.9);
   COMMIT;`,
  "ck_hito_latitud",
);

await expectError(
  "M02: estado operativo fuera del dominio",
  `BEGIN;
   INSERT INTO hito (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
                     estado_operativo, libre_acceso, latitud, longitud)
   VALUES ('Hito inválido', 'Catedral', 'Libertador', 'Distrito Capital',
           'abandonado', true, 10.5, -66.9);
   COMMIT;`,
  "ck_hito_estado_operativo",
);

await expectError(
  "M04: apertura posterior al cierre",
  `BEGIN;
   INSERT INTO hito_horario (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
                             dia, apertura, cierre)
   VALUES ('Casa Natal Bolívar', 'Catedral', 'Libertador', 'Distrito Capital',
           'viernes', '18:00', '09:00');
   COMMIT;`,
  "ck_hito_horario_rango",
);

await expectError(
  "M05: dos horarios para el mismo día",
  `BEGIN;
   INSERT INTO hito_horario (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
                             dia, apertura, cierre)
   VALUES ('Casa Natal Bolívar', 'Catedral', 'Libertador', 'Distrito Capital',
           'martes', '18:00', '20:00');
   COMMIT;`,
  "pk_hito_horario",
);

await expectError(
  "M03: agregar horario a un hito de libre acceso",
  `BEGIN;
   INSERT INTO hito_horario (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
                             dia, apertura, cierre)
   VALUES ('Plaza Bolívar', 'Catedral', 'Libertador', 'Distrito Capital',
           'lunes', '08:00', '12:00');
   COMMIT;`,
  "ck_hito_libre_acceso_horarios",
);

await expectError(
  "M03: hito sin horarios declarado con libre_acceso = false",
  `BEGIN;
   INSERT INTO hito (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
                     estado_operativo, libre_acceso, latitud, longitud)
   VALUES ('Hito sin horario', 'Catedral', 'Libertador', 'Distrito Capital',
           'disponible', false, 10.51, -66.91);
   INSERT INTO hito_categoria (nombre_hito, nombre_parroquia, nombre_municipio,
                               nombre_estado, nombre_categoria)
   VALUES ('Hito sin horario', 'Catedral', 'Libertador', 'Distrito Capital', 'Histórico');
   COMMIT;`,
  "ck_hito_libre_acceso_horarios",
);

await expectError(
  "M08: evento en un hito cerrado permanentemente",
  `BEGIN;
   INSERT INTO evento (nombre_evento, nombre_hito, nombre_parroquia, nombre_municipio,
                       nombre_estado, fecha_inicio, fecha_fin)
   VALUES ('Evento inválido', 'Antigua Aduana de Coro', 'San Gabriel', 'Miranda', 'Falcón',
           '2026-11-01', '2026-11-02');
   COMMIT;`,
  "ck_evento_hito_abierto",
);

await expectError(
  "M08: cerrar un hito que tiene eventos",
  `BEGIN;
   UPDATE hito SET estado_operativo = 'cerrado permanentemente'
    WHERE nombre_hito = 'Casa Natal Bolívar'
      AND nombre_parroquia = 'Catedral'
      AND nombre_municipio = 'Libertador'
      AND nombre_estado = 'Distrito Capital';
   COMMIT;`,
  "ck_hito_cierre_con_eventos",
);

await expectError(
  "FK: parroquia de un municipio inexistente",
  `BEGIN;
   INSERT INTO parroquia (nombre_parroquia, nombre_municipio, nombre_estado)
   VALUES ('Parroquia fantasma', 'Municipio fantasma', 'Distrito Capital');
   COMMIT;`,
  "fk_parroquia_municipio",
);

const flip = await db.exec(
  `BEGIN;
   DELETE FROM hito_horario
    WHERE nombre_hito = 'Museo de Bellas Artes'
      AND nombre_parroquia = 'El Recreo'
      AND nombre_municipio = 'Libertador'
      AND nombre_estado = 'Distrito Capital';
   COMMIT;`,
);
const flipped = await db.query(
  `SELECT libre_acceso FROM hito
    WHERE nombre_hito = 'Museo de Bellas Artes'
      AND nombre_parroquia = 'El Recreo'
      AND nombre_municipio = 'Libertador'
      AND nombre_estado = 'Distrito Capital'`,
);
if (flipped.rows[0]?.libre_acceso === true) {
  pass("M03: al borrar el último horario el hito vuelve a ser de libre acceso");
} else {
  fail("M03: al borrar el último horario el hito vuelve a ser de libre acceso", "libre_acceso no cambió");
}

// ---------------------------------------------------------------------------
// Punto de anclaje (R01, R09)
// ---------------------------------------------------------------------------

await expectError(
  "M09: escala no positiva en un punto de anclaje",
  `BEGIN;
   INSERT INTO punto_anclaje (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
                              codigo, id_recurso_3d, escala, radio_activacion,
                              latitud, longitud, altitud, azimut, inclinacion, rotacion)
   VALUES ('Plaza Bolívar', 'Catedral', 'Libertador', 'Distrito Capital',
           'PA-99', 'recurso', 0, 10, 10.5061, -66.9147, 886, 45, 10, 0);
   COMMIT;`,
  "ck_punto_anclaje_escala",
);

await expectError(
  "M09: azimut fuera de [0, 360)",
  `BEGIN;
   INSERT INTO punto_anclaje (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
                              codigo, id_recurso_3d, escala, radio_activacion,
                              latitud, longitud, altitud, azimut, inclinacion, rotacion)
   VALUES ('Plaza Bolívar', 'Catedral', 'Libertador', 'Distrito Capital',
           'PA-99', 'recurso', 1, 10, 10.5061, -66.9147, 886, 360, 10, 0);
   COMMIT;`,
  "ck_punto_anclaje_azimut",
);

await expectError(
  "M09: inclinación fuera de [-90, 90]",
  `BEGIN;
   INSERT INTO punto_anclaje (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
                              codigo, id_recurso_3d, escala, radio_activacion,
                              latitud, longitud, altitud, azimut, inclinacion, rotacion)
   VALUES ('Plaza Bolívar', 'Catedral', 'Libertador', 'Distrito Capital',
           'PA-99', 'recurso', 1, 10, 10.5061, -66.9147, 886, 45, -91, 0);
   COMMIT;`,
  "ck_punto_anclaje_inclinacion",
);

// ---------------------------------------------------------------------------
// Movilidad (R01, R16–R20)
// ---------------------------------------------------------------------------

await expectError(
  "M01: latitud fuera de rango en una parada",
  `BEGIN;
   INSERT INTO parada (codigo_oficial, nombre, modalidad, tarifa, nivel_accesibilidad,
                       estado_operativo, frecuencia_min, aforo_max, apertura, cierre,
                       latitud, longitud, codigo_via)
   VALUES ('P-999', 'Parada inválida', 'metro', 0, 1, 'activa', 5, 50,
           '05:00', '23:00', 120, -66.9, 'V-001');
   COMMIT;`,
  "ck_parada_latitud",
);

await expectError(
  "M16: modalidad de parada fuera del dominio",
  `BEGIN;
   INSERT INTO parada (codigo_oficial, nombre, modalidad, tarifa, nivel_accesibilidad,
                       estado_operativo, frecuencia_min, aforo_max, apertura, cierre,
                       latitud, longitud, codigo_via)
   VALUES ('P-999', 'Parada inválida', 'tranvía', 0, 1, 'activa', 5, 50,
           '05:00', '23:00', 10.5, -66.9, 'V-001');
   COMMIT;`,
  "ck_parada_modalidad",
);

await expectError(
  "M17: estado operativo de parada fuera del dominio",
  `BEGIN;
   INSERT INTO parada (codigo_oficial, nombre, modalidad, tarifa, nivel_accesibilidad,
                       estado_operativo, frecuencia_min, aforo_max, apertura, cierre,
                       latitud, longitud, codigo_via)
   VALUES ('P-999', 'Parada inválida', 'metro', 0, 1, 'clausurada', 5, 50,
           '05:00', '23:00', 10.5, -66.9, 'V-001');
   COMMIT;`,
  "ck_parada_estado",
);

await expectError(
  "M18: tarifa negativa",
  `BEGIN;
   INSERT INTO parada (codigo_oficial, nombre, modalidad, tarifa, nivel_accesibilidad,
                       estado_operativo, frecuencia_min, aforo_max, apertura, cierre,
                       latitud, longitud, codigo_via)
   VALUES ('P-999', 'Parada inválida', 'metro', -1, 1, 'activa', 5, 50,
           '05:00', '23:00', 10.5, -66.9, 'V-001');
   COMMIT;`,
  "ck_parada_tarifa",
);

await expectError(
  "M18: frecuencia no positiva",
  `BEGIN;
   INSERT INTO parada (codigo_oficial, nombre, modalidad, tarifa, nivel_accesibilidad,
                       estado_operativo, frecuencia_min, aforo_max, apertura, cierre,
                       latitud, longitud, codigo_via)
   VALUES ('P-999', 'Parada inválida', 'metro', 0, 1, 'activa', 0, 50,
           '05:00', '23:00', 10.5, -66.9, 'V-001');
   COMMIT;`,
  "ck_parada_frecuencia",
);

await expectError(
  "M18: apertura posterior al cierre en una parada",
  `BEGIN;
   INSERT INTO parada (codigo_oficial, nombre, modalidad, tarifa, nivel_accesibilidad,
                       estado_operativo, frecuencia_min, aforo_max, apertura, cierre,
                       latitud, longitud, codigo_via)
   VALUES ('P-999', 'Parada inválida', 'metro', 0, 1, 'activa', 5, 50,
           '20:00', '08:00', 10.5, -66.9, 'V-001');
   COMMIT;`,
  "ck_parada_horario",
);

await expectError(
  "M19: parada activa en una vía con cierre total por mantenimiento",
  `BEGIN;
   INSERT INTO parada (codigo_oficial, nombre, modalidad, tarifa, nivel_accesibilidad,
                       estado_operativo, frecuencia_min, aforo_max, apertura, cierre,
                       latitud, longitud, codigo_via)
   VALUES ('P-999', 'Parada inválida', 'metro', 0, 1, 'activa', 5, 50,
           '05:00', '23:00', 10.5, -66.9, 'V-004');
   COMMIT;`,
  "ck_parada_via_cerrada",
);

await expectError(
  "M19: cerrar por mantenimiento una vía con paradas activas",
  `BEGIN;
   UPDATE via SET estado = 'cierre total por mantenimiento' WHERE codigo = 'V-001';
   COMMIT;`,
  "ck_via_cierre_con_paradas",
);

await expectError(
  "M20: tipo de vía fuera del dominio",
  `BEGIN;
   INSERT INTO via (codigo, nombre, tipo, condicion_terreno, desnivel, estado)
   VALUES ('V-999', 'Autopista', 'autopista', 'asfalto', 0, 'operativa');
   COMMIT;`,
  "ck_via_tipo",
);

await expectError(
  "M20: modo de transporte fuera del dominio",
  `BEGIN;
   INSERT INTO via_modo_permitido (codigo_via, modo) VALUES ('V-001', 'patineta');
   COMMIT;`,
  "ck_via_modo_permitido_modo",
);

await expectError(
  "FK: parada en una vía inexistente",
  `BEGIN;
   INSERT INTO parada (codigo_oficial, nombre, modalidad, tarifa, nivel_accesibilidad,
                       estado_operativo, frecuencia_min, aforo_max, apertura, cierre,
                       latitud, longitud, codigo_via)
   VALUES ('P-999', 'Parada inválida', 'metro', 0, 1, 'activa', 5, 50,
           '05:00', '23:00', 10.5, -66.9, 'V-999');
   COMMIT;`,
  "fk_parada_via",
);

// ---------------------------------------------------------------------------
// Actores (T09–T11, T19, M46)
// ---------------------------------------------------------------------------

await expectCount("semilla: 4 visitantes", "SELECT count(*) FROM visitante", 4);
await expectCount(
  "semilla: 5 necesidades de accesibilidad",
  "SELECT count(*) FROM visitante_accesibilidad",
  5,
);
await expectCount("semilla: 3 guías", "SELECT count(*) FROM guia", 3);
await expectCount("semilla: 5 especialidades de guía", "SELECT count(*) FROM guia_especialidad", 5);
await expectCount("semilla: 5 idiomas de guía", "SELECT count(*) FROM guia_idioma", 5);
await expectCount("semilla: 3 comercios", "SELECT count(*) FROM comercio", 3);
await expectCount("semilla: 3 instituciones", "SELECT count(*) FROM institucion", 3);
await expectCount("semilla: 4 validadores", "SELECT count(*) FROM validador", 4);
await expectCount("semilla: 9 usuarios", "SELECT count(*) FROM usuario", 9);

await expectError(
  "M46: grupo sanguíneo fuera del dominio",
  `BEGIN;
   INSERT INTO visitante (nro_documento, nombres, apellidos, pais_origen, idioma_nativo,
                          telefono_emergencia, grupo_sanguineo)
   VALUES ('V-99999999', 'Prueba', 'Prueba', 'Venezuela', 'español', '+58 412-0000000', 'Z+');
   COMMIT;`,
  "ck_visitante_grupo_sanguineo",
);

await expectError(
  "M46: tarifa por hora negativa de un guía",
  `BEGIN;
   INSERT INTO guia (id_guia, rtn, licencia, acreditacion, tarifa_hora,
                     anios_trayectoria, zona_asignada)
   VALUES ('G-999', 'J-99999999-9', 'LIC-9999-999', 'Acreditación', -1, 0, 'Zona');
   COMMIT;`,
  "ck_guia_tarifa_hora",
);

await expectError(
  "M46: años de trayectoria negativos",
  `BEGIN;
   INSERT INTO guia (id_guia, rtn, licencia, acreditacion, tarifa_hora,
                     anios_trayectoria, zona_asignada)
   VALUES ('G-999', 'J-99999999-9', 'LIC-9999-999', 'Acreditación', 1, -1, 'Zona');
   COMMIT;`,
  "ck_guia_anios_trayectoria",
);

await expectError(
  "M46: aforo de comercio no positivo",
  `BEGIN;
   INSERT INTO comercio (rif, razon_social, categoria_comercial, aforo,
                         cuenta_bancaria, horario)
   VALUES ('J-99999999-9', 'Comercio inválido', 'prueba', 0,
           '0102-0000-0000-0000', 'lunes a viernes, 8:00 a 17:00');
   COMMIT;`,
  "ck_comercio_aforo",
);

await expectError(
  "M46: nivel territorial fuera del dominio",
  `BEGIN;
   INSERT INTO institucion (rif, denominacion, nivel_territorial,
                            funcionario_enlace, decreto_adscripcion)
   VALUES ('G-99999999-9', 'Institución inválida', 'regional', 'Prueba', 'Decreto 999');
   COMMIT;`,
  "ck_institucion_nivel_territorial",
);

await expectError(
  "T19: dos guías con el mismo RTN y licencia",
  `BEGIN;
   INSERT INTO guia (id_guia, rtn, licencia, acreditacion, tarifa_hora,
                     anios_trayectoria, zona_asignada)
   VALUES ('G-999', 'J-12345678-9', 'LIC-2024-001', 'Acreditación', 1, 0, 'Zona');
   COMMIT;`,
  "ak_guia_rtn_licencia",
);

await expectError(
  "T09: usuario VISITANTE sin documento",
  `BEGIN;
   INSERT INTO usuario (id_usuario, contrasena, tipo)
   VALUES ('USR-999', 'hash-de-prueba', 'VISITANTE');
   COMMIT;`,
  "ck_usuario_tipo_actor",
);

await expectError(
  "T09: usuario COMERCIO apuntando a un guía",
  `BEGIN;
   INSERT INTO usuario (id_usuario, contrasena, tipo, id_guia)
   VALUES ('USR-999', 'hash-de-prueba', 'COMERCIO', 'G-001');
   COMMIT;`,
  "ck_usuario_tipo_actor",
);

await expectError(
  "T10: segundo usuario para el mismo visitante",
  `BEGIN;
   INSERT INTO usuario (id_usuario, contrasena, tipo, nro_documento)
   VALUES ('USR-999', 'hash-de-prueba', 'VISITANTE', 'V-12345678');
   COMMIT;`,
  "ak_usuario_visitante",
);

await expectError(
  "T11: validador COMERCIO apuntando a un guía",
  `BEGIN;
   INSERT INTO validador (id_validador, tipo, id_guia)
   VALUES ('VAL-999', 'COMERCIO', 'G-001');
   COMMIT;`,
  "ck_validador_tipo_actor",
);

await expectError(
  "T11: dos validadores para el mismo comercio",
  `BEGIN;
   INSERT INTO validador (id_validador, tipo, rif_comercio)
   VALUES ('VAL-999', 'COMERCIO', 'J-41001010-1');
   COMMIT;`,
  "ak_validador_comercio",
);

await expectError(
  "FK: usuario de un visitante inexistente",
  `BEGIN;
   INSERT INTO usuario (id_usuario, contrasena, tipo, nro_documento)
   VALUES ('USR-999', 'hash-de-prueba', 'VISITANTE', 'V-00000000');
   COMMIT;`,
  "fk_usuario_visitante",
);

await expectCount("semilla: 7 rutas", "SELECT count(*) FROM ruta", 7);
await expectCount("semilla: 21 posiciones", "SELECT count(*) FROM ruta_punto", 21);

for (const [name, sql, constraint] of [
  ["T04: la ruta no puede perder todas sus posiciones",
    "DELETE FROM ruta_punto WHERE nombre_ruta = 'Centro Histórico de Caracas'", "t04_ruta_min_puntos"],
  ["M10: el orden no admite saltos",
    "UPDATE ruta_punto SET orden = 5 WHERE nombre_ruta = 'Centro Histórico de Caracas' AND orden = 3",
    "m10_ruta_orden"],
  ["T05: la ruta no puede perder todas sus vías",
    "DELETE FROM ruta_via WHERE nombre_ruta = 'Centro Histórico de Caracas'", "t05_ruta_min_via"],
  ["M14: cambiar la vía de una parada revalida los itinerarios",
    "UPDATE parada SET codigo_via = 'V-002' WHERE codigo_oficial = 'P-001'", "m14_ruta_via_parada"],
  ["M15: el catálogo no puede cerrar definitivamente un hito del itinerario",
    "UPDATE hito SET estado_operativo = 'cerrado permanentemente' WHERE nombre_hito = 'Parque Los Caobos'",
    "m15_ruta_hito_cerrado"],
  ["M21: quitar el único modo compatible revalida las rutas dinámicas",
    "DELETE FROM via_modo_permitido WHERE codigo_via = 'V-001' AND modo = 'a pie'", "m21_ruta_modo"],
  ["Clasificación: una ruta conserva al menos una categoría",
    "DELETE FROM ruta_categoria WHERE nombre_ruta = 'Centro Histórico de Caracas'", "ck_ruta_min_categoria"],
  ["T06: una ruta dinámica requiere un visitante creador",
    "UPDATE ruta SET nro_documento = NULL WHERE tipo = 'Dinámica'", "ck_ruta_creador"],
  ["T07: un punto no puede ser a la vez un hito y una parada",
    "UPDATE ruta_punto SET codigo_oficial = 'P-001' WHERE nombre_ruta = 'Centro Histórico de Caracas' AND orden = 1",
    "ck_ruta_punto_destino"],
]) {
  await expectError(name, `BEGIN; ${sql}; COMMIT;`, constraint);
}


await expectCount("semilla: dos experiencias", "SELECT count(*) FROM experiencia", 2);
await expectCount("semilla: cada experiencia incluye dos hitos", "SELECT count(*) FROM experiencia_incluye_hito", 4);
await expectCount("semilla: credencial pasada figura vencida", `SELECT count(*) FROM credencial
  WHERE codigo = 'CR-DEMO-03' AND estado_credencial(estado, fecha_hora_visita) = 'Vencido'`, 1);

for (const [name, sql, constraint] of [
  ["M22: el vencimiento debe ser posterior a la activación",
    "UPDATE experiencia SET fecha_vencimiento = fecha_activacion", "m22_experiencia_vigencia"],
  ["M25: un código promocional no se repite en fechas solapadas",
    "UPDATE experiencia SET codigo_promocional = 'CASCO-10' WHERE codigo_promocional = 'CAOBOS-5'",
    "m25_experiencia_codigo_vigente"],
  ["M26: el guía debe acompañar la ruta",
    "UPDATE experiencia SET id_guia = 'G-002' WHERE codigo_promocional = 'CAOBOS-5'", "m26_experiencia_guia"],
  ["M27: un cambio de ruta no puede sacar un hito de una experiencia",
    "DELETE FROM ruta_punto WHERE nombre_ruta = 'Bellas Artes y Los Caobos' AND orden = 3",
    "m27_experiencia_hito_ruta"],
  ["T14: una experiencia debe tener hitos",
    "DELETE FROM experiencia_incluye_hito WHERE id_experiencia = (SELECT id_experiencia FROM experiencia WHERE codigo_promocional = 'CAOBOS-5')",
    "t14_experiencia_hitos"],
  ["M30: marcar canjeada requiere validador y hora",
    "UPDATE credencial SET estado = 'Canjeado' WHERE codigo = 'CR-DEMO-01'", "m30_credencial_canje"],
  ["M31: un canje se rechaza fuera de la fecha de visita",
    "UPDATE credencial SET estado = 'Canjeado', id_validador = 'VAL-001', fecha_hora_canje = fecha_hora_visita + interval '1 day' WHERE codigo = 'CR-DEMO-01'",
    "m31_credencial_horario_canje"],
  ["M31: un canje se rechaza fuera del horario del hito",
    `UPDATE credencial SET nombre_hito = 'Casa Natal Bolívar', id_experiencia = NULL,
        estado = 'Canjeado', id_validador = 'VAL-001',
        fecha_hora_canje = fecha_hora_visita::date + time '03:00'
      WHERE codigo = 'CR-DEMO-01'`, "m31_credencial_horario_canje"],
  ["M32: no se emite una credencial para un hito cerrado",
    `UPDATE credencial SET (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado, id_experiencia) =
      ('Antigua Aduana de Coro', 'San Gabriel', 'Miranda', 'Falcón', NULL) WHERE codigo = 'CR-DEMO-01'`,
    "m32_credencial_hito_cerrado"],
  ["Solo se borra una credencial cancelada",
    "DELETE FROM credencial WHERE codigo = 'CR-DEMO-02'", "ck_credencial_baja"],
  ["Canje no reversible",
    "UPDATE credencial SET estado = 'Emitido', id_validador = NULL, fecha_hora_canje = NULL WHERE codigo = 'CR-DEMO-02'",
    "ck_credencial_transicion"],
]) {
  await expectError(name, `BEGIN; ${sql}; COMMIT;`, constraint);
}

await db.exec("CALL canjear_credencial('CR-DEMO-01', 'VAL-003')");
await expectCount("Canje: guarda una vez el validador y la hora",
  `SELECT count(*) FROM credencial WHERE codigo = 'CR-DEMO-01'
    AND estado = 'Canjeado' AND id_validador = 'VAL-003' AND fecha_hora_canje IS NOT NULL`, 1);
await expectError("Canje: rechaza reutilización", "CALL canjear_credencial('CR-DEMO-01', 'VAL-003')",
  "ck_credencial_canje_disponible");

await expectCount("semilla: incidencia preliminar de visitante",
  "SELECT count(*) FROM incidencia WHERE nro_reporte = 1 AND estado = 'Preliminar'", 1);
await expectCount("semilla: incidencia institucional activa",
  "SELECT count(*) FROM incidencia WHERE nro_reporte = 2 AND estado = 'Activa'", 1);
await expectCount("semilla: cierre institucional registrado",
  "SELECT count(*) FROM incidencia WHERE nro_reporte = 3 AND estado = 'Resuelta' AND fecha_hora_cierre IS NOT NULL", 1);

for (const [name, sql, constraint] of [
  ["M34: un comercio no puede reportar", "UPDATE incidencia SET id_usuario_reporta = 'USR-005' WHERE nro_reporte = 1", "m34_incidencia_reportante"],
  ["M36: reporte de visitante no se activa sin confirmación", "UPDATE incidencia SET estado = 'Activa' WHERE nro_reporte = 1", "m36_incidencia_confirmacion"],
  ["M38: reporte activo requiere resolución o prórroga vigente",
    "UPDATE incidencia SET fecha_hora_deteccion = now() - interval '3 days', fecha_estimada_resolucion = now() - interval '2 days' WHERE nro_reporte = 2",
    "m38_incidencia_vigencia"],
  ["Incidencias: se borran solo resueltas", "DELETE FROM incidencia WHERE nro_reporte = 2", "ck_incidencia_baja"],
  ["M43: la evaluación de ruta requiere recorrido del visitante", "UPDATE evaluacion SET nro_documento = 'P-9988776' WHERE codigo = 1",
    "m43_m44_evaluacion_verificada"],
  ["M44: una visita posterior no sirve de evidencia", "UPDATE evaluacion SET fecha_emision = fecha_emision - interval '10 days' WHERE codigo = 2",
    "m43_m44_evaluacion_verificada"],
  ["M44: se protege la visita que respalda una evaluación", "DELETE FROM visita WHERE nro_documento = 'V-23456789'",
    "m43_m44_evaluacion_verificada"],
  ["M43: se protege el recorrido que respalda una evaluación", "DELETE FROM recorrido WHERE nro_documento = 'V-12345678'",
    "m43_m44_evaluacion_verificada"],
]) await expectError(name, `BEGIN; ${sql}; COMMIT;`, constraint);

await db.exec("CALL gestionar_incidencia(1, 'confirmar', 'G-20012345-1', 'Medio', NULL, NULL)");
await expectError("M41: cierra la institución que confirmó",
  "CALL gestionar_incidencia(1, 'cerrar', 'G-20023456-2', NULL, NULL, NULL)", "m41_incidencia_misma_institucion");
await db.exec("CALL gestionar_incidencia(1, 'cerrar', 'G-20012345-1', NULL, NULL, NULL)");
await expectCount("Confirmación y cierre registran la institución y su fecha",
  "SELECT count(*) FROM incidencia WHERE nro_reporte = 1 AND estado = 'Resuelta' AND fecha_hora_cierre > fecha_hora_confirmacion", 1);

await expectCount(
  "R06: la semilla guarda el promedio del hito evaluado",
  `SELECT count(*) FROM hito
    WHERE nombre_hito = 'Museo de Bellas Artes'
      AND nombre_parroquia = 'El Recreo'
      AND nombre_municipio = 'Libertador'
      AND nombre_estado = 'Distrito Capital'
      AND calificacion_promedio = 4.00`,
  1,
);
await expectCount(
  "R06: un hito sin evaluaciones no tiene promedio",
  `SELECT count(*) FROM hito
    WHERE nombre_hito = 'Plaza Bolívar'
      AND nombre_parroquia = 'Catedral'
      AND nombre_municipio = 'Libertador'
      AND nombre_estado = 'Distrito Capital'
      AND calificacion_promedio IS NULL`,
  1,
);
await db.exec(`INSERT INTO evaluacion (nro_documento, nombre_hito, nombre_parroquia,
    nombre_municipio, nombre_estado, calificacion, indice_seguridad, opinion)
  VALUES ('V-23456789', 'Museo de Bellas Artes', 'El Recreo', 'Libertador',
    'Distrito Capital', 2, 4, 'Segunda opinión.')`);
await expectCount(
  "R06: el promedio se recalcula al agregar una evaluación",
  `SELECT count(*) FROM hito
    WHERE nombre_hito = 'Museo de Bellas Artes'
      AND nombre_parroquia = 'El Recreo'
      AND nombre_municipio = 'Libertador'
      AND nombre_estado = 'Distrito Capital'
      AND calificacion_promedio = 3.00`,
  1,
);
await db.exec(`DELETE FROM evaluacion
  WHERE nro_documento = 'V-23456789'
    AND nombre_hito = 'Museo de Bellas Artes'
    AND calificacion = 2`);
await expectCount(
  "R06: el promedio se recalcula al borrar una evaluación",
  `SELECT count(*) FROM hito
    WHERE nombre_hito = 'Museo de Bellas Artes'
      AND nombre_parroquia = 'El Recreo'
      AND nombre_municipio = 'Libertador'
      AND nombre_estado = 'Distrito Capital'
      AND calificacion_promedio = 4.00`,
  1,
);

await db.exec(`CALL reemplazar_horarios_hito('Casa Natal Bolívar', 'Catedral',
  'Libertador', 'Distrito Capital',
  '[{"dia":"lunes","apertura":"09:00","cierre":"17:00"}]'::jsonb)`);
await expectCount(
  "T07: reemplazar_horarios_hito reemplaza el conjunto de horarios",
  `SELECT count(*) FROM hito_horario
    WHERE nombre_hito = 'Casa Natal Bolívar'
      AND nombre_parroquia = 'Catedral'
      AND nombre_municipio = 'Libertador'
      AND nombre_estado = 'Distrito Capital'
      AND dia = 'lunes' AND apertura = '09:00' AND cierre = '17:00'`,
  1,
);
await expectError(
  "T07: reemplazar_horarios_hito valida el rango de apertura y cierre",
  `CALL reemplazar_horarios_hito('Casa Natal Bolívar', 'Catedral',
    'Libertador', 'Distrito Capital',
    '[{"dia":"martes","apertura":"18:00","cierre":"09:00"}]'::jsonb)`,
  "ck_hito_horario_rango",
);
await expectError(
  "T07: reemplazar_horarios_hito rechaza un hito inexistente",
  `CALL reemplazar_horarios_hito('No existe', 'Catedral', 'Libertador',
    'Distrito Capital', '[]'::jsonb)`,
  "no existe",
);

// ---------------------------------------------------------------------------
// Reportes R-01 a R-04
// ---------------------------------------------------------------------------

await db.exec("BEGIN");
await db.exec(`INSERT INTO recorrido
    (nro_documento, fecha_hora, nombre_ruta, municipio_ruta, estado_ruta, fecha_completado)
  VALUES
    ('V-12345678', '2026-01-04 10:00:00', 'Centro Histórico de Caracas',
     'Libertador', 'Distrito Capital', '2026-01-04 11:30:00'),
    ('V-12345678', '2026-01-05 09:10:00', 'Centro Histórico de Caracas',
     'Libertador', 'Distrito Capital', '2026-01-05 10:40:00'),
    ('V-23456789', '2026-01-05 09:50:00', 'Centro Histórico de Caracas',
     'Libertador', 'Distrito Capital', '2026-01-05 11:20:00'),
    ('P-9988776',  '2026-01-06 15:30:00', 'Centro Histórico de Caracas',
     'Libertador', 'Distrito Capital', '2026-01-06 17:00:00')`);
await expectCount(
  "R-01: afluencia por ruta del período",
  `SELECT count(*) FROM reporte_afluencia_ruta('2026-01-05', '2026-01-06')
    WHERE nombre_ruta = 'Centro Histórico de Caracas'
      AND total_recorridos = 3 AND visitantes = 3 AND completados = 3
      AND hora_pico = 9 AND recorridos_hora_pico = 2
      AND promedio_diario = 1.50 AND variacion_porcentual = 200.00`,
  1,
);
await db.exec("ROLLBACK");
await expectError(
  "R-01: rechaza un rango de fechas invertido",
  "SELECT * FROM reporte_afluencia_ruta('2026-01-06', '2026-01-05')",
  "posterior a la final",
);
await expectCount(
  "R-01: el período por defecto cubre los últimos 30 días",
  `SELECT count(*) FROM reporte_afluencia_ruta()
    WHERE total_recorridos = 1 AND visitantes = 1`,
  1,
);

await db.exec("BEGIN");
await db.exec(`INSERT INTO incidencia
    (id_usuario_reporta, codigo_via, narrativa, severidad,
     fecha_hora_deteccion, fecha_estimada_resolucion)
  VALUES ('USR-007', 'V-001', 'Cierre de prueba R-02', 'Bajo', '2026-01-02 08:00:00',
    (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas') + interval '1 day')`);
await db.exec(`UPDATE incidencia
    SET estado = 'Resuelta', rif_institucion_cierra = 'G-20012345-1',
        fecha_hora_cierre = '2026-01-02 10:00:00'
  WHERE narrativa = 'Cierre de prueba R-02'`);
await expectCount(
  "R-02: la zona de una vía y su tiempo promedio de resolución",
  `SELECT count(*) FROM reporte_incidencias_zona()
    WHERE zona = 'Vía Avenida Bolívar'
      AND promedio_resolucion_horas = 2.00`,
  1,
);
await db.exec(`INSERT INTO incidencia
    (id_usuario_reporta, nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
     narrativa, severidad, fecha_hora_deteccion, fecha_estimada_resolucion)
  VALUES ('USR-007', 'Parque Los Caobos', 'El Recreo', 'Libertador', 'Distrito Capital',
    'Luminaria de prueba R-02', 'Crítico',
    (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas') - interval '3 hours',
    (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas') + interval '2 days')`);
await expectCount(
  "R-02: la zona de un hito agrupa severidad y elemento afectado",
  `SELECT count(*) FROM reporte_incidencias_zona('Distrito Capital', 'Libertador')
    WHERE zona = 'El Recreo, Libertador, Distrito Capital'
      AND severidad = 'Crítico'
      AND incidencias_activas = 1
      AND elementos_afectados = 'Hito: Parque Los Caobos'
      AND total_zona = 1`,
  1,
);
await db.exec("ROLLBACK");

await expectCount(
  "R-03: el inventario clasifica los hitos de la semilla",
  `SELECT count(*) FROM reporte_conservacion_hitos()
    WHERE (nombre_hito = 'Antigua Aduana de Coro' AND estado_conservacion = 'Fuera de servicio')
       OR (nombre_hito = 'Teléfono Waraira' AND estado_conservacion = 'En restauración')
       OR (nombre_hito = 'Jardín Botánico' AND estado_conservacion = 'Clausurado')
       OR (nombre_hito = 'Museo de Bellas Artes' AND estado_conservacion = 'Óptimo'
           AND total_visitas = 1 AND total_evaluaciones = 1
           AND calificacion_promedio = 4.00)`,
  4,
);
await expectCount(
  "R-03: el filtro por parroquia acota el inventario",
  "SELECT count(*) FROM reporte_conservacion_hitos(NULL, 'San Gabriel')",
  1,
);
await db.exec("BEGIN");
await db.exec(`INSERT INTO incidencia
    (id_usuario_reporta, nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
     narrativa, severidad, fecha_hora_deteccion, fecha_estimada_resolucion)
  VALUES
    ('USR-007', 'Parque Los Caobos', 'El Recreo', 'Libertador', 'Distrito Capital',
     'Vidrio roto en el acceso.', 'Crítico',
     (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas') - interval '4 hours',
     (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas') + interval '2 days'),
    ('USR-007', 'Panteón Nacional', 'Altagracia', 'Libertador', 'Distrito Capital',
     'Señalización desgastada.', 'Medio',
     (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas') - interval '5 hours',
     (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas') + interval '3 days')`);
await expectCount(
  "R-03: una incidencia activa crítica marca el hito como crítico",
  `SELECT count(*) FROM reporte_conservacion_hitos()
    WHERE nombre_hito = 'Parque Los Caobos'
      AND estado_conservacion = 'Crítico' AND incidencias_criticas = 1`,
  1,
);
await expectCount(
  "R-03: una incidencia activa no crítica deja el hito en observación",
  `SELECT count(*) FROM reporte_conservacion_hitos()
    WHERE nombre_hito = 'Panteón Nacional'
      AND estado_conservacion = 'En observación' AND incidencias_activas = 1`,
  1,
);
await db.exec("ROLLBACK");

await expectCount(
  "R-04: lista los guías certificados con idiomas y especialidades",
  `SELECT count(*) FROM reporte_guias_certificados()
    WHERE id_guia = 'G-001'
      AND idiomas = 'español, inglés'
      AND especialidades = 'arquitectura, gastronomía, historia'
      AND rutas_asignadas = 2`,
  1,
);
await expectCount(
  "R-04: el filtro por idioma devuelve solo los guías que lo hablan",
  "SELECT count(*) FROM reporte_guias_certificados(NULL, 'inglés')",
  1,
);
await expectCount(
  "R-04: los filtros por zona y especialidad se combinan",
  "SELECT count(*) FROM reporte_guias_certificados('Coro', NULL, 'patrimonio')",
  1,
);
await expectCount(
  "R-04: un filtro sin coincidencias devuelve cero filas",
  "SELECT count(*) FROM reporte_guias_certificados('Coro', 'inglés')",
  0,
);

// ---------------------------------------------------------------------------
// Seguridad (T09): roles, cuentas, privilegios del sistema y de objetos.
// ---------------------------------------------------------------------------

await expectCount(
  "seguridad: las cuentas existen, inician sesión y no son superusuarias",
  `SELECT count(*) FROM pg_roles
    WHERE rolname IN ('rv_app', 'rv_analista', 'rv_admin')
      AND rolcanlogin AND NOT rolsuper AND NOT rolcreatedb AND NOT rolcreaterole
      AND NOT rolbypassrls`,
  3,
);

await expectCount(
  "seguridad: las contraseñas se guardan con SCRAM-SHA-256",
  `SELECT count(*) FROM pg_authid
    WHERE rolname IN ('rv_app', 'rv_analista', 'rv_admin')
      AND rolpassword LIKE 'SCRAM-SHA-256$%'`,
  3,
);

await expectCount(
  "seguridad: rv_analista solo hereda el rol de reportes",
  `SELECT count(*) FROM pg_auth_members m
     JOIN pg_roles r ON r.oid = m.member
    WHERE r.rolname = 'rv_analista'`,
  1,
);

await expectCount(
  "seguridad: rv_operador agrupa los ocho módulos y reportes",
  `SELECT count(*) FROM pg_auth_members m
     JOIN pg_roles r ON r.oid = m.member
    WHERE r.rolname = 'rv_operador'`,
  9,
);

await expectCount(
  "seguridad: las tres cuentas pueden conectarse a la base",
  `SELECT count(*) FROM pg_roles r
    WHERE r.rolname IN ('rv_app', 'rv_analista', 'rv_admin')
      AND has_database_privilege(r.rolname, current_database(), 'CONNECT')`,
  3,
);

await expectCount(
  "seguridad: PUBLIC ya no se conecta a la base",
  `SELECT count(*) FROM pg_database d, aclexplode(d.datacl) a
    WHERE d.datname = current_database()
      AND a.grantee = 0 AND a.privilege_type = 'CONNECT'`,
  0,
);

await expectCount(
  "seguridad: PUBLIC ya no usa el esquema public",
  `SELECT count(*) FROM pg_namespace n, aclexplode(n.nspacl) a
    WHERE n.nspname = 'public' AND a.grantee = 0 AND a.privilege_type = 'USAGE'`,
  0,
);

await expectAllowedAs(
  "seguridad: rv_app escribe en las tablas de su módulo",
  "rv_app",
  "UPDATE estado SET nombre_estado = nombre_estado WHERE false",
);

await expectDeniedAs(
  "seguridad: rv_app no puede truncar tablas",
  "rv_app",
  "TRUNCATE estado",
);

await expectDeniedAs(
  "seguridad: rv_app no puede crear tablas",
  "rv_app",
  "CREATE TABLE zz_seguridad (dato integer)",
  "permission denied for schema public",
);

// rv_lectura: el rol de solo lectura del que heredan los reportes y los módulos.
await expectAllowedAs(
  "seguridad: rv_lectura lee el padrón completo",
  "rv_lectura",
  "SELECT count(*) FROM hito",
);
await expectAllowedAs(
  "seguridad: rv_lectura lee las rutas y sus posiciones",
  "rv_lectura",
  "SELECT count(*) FROM ruta_punto",
);
await expectDeniedAs(
  "seguridad: rv_lectura no escribe en ninguna tabla",
  "rv_lectura",
  "INSERT INTO categoria (nombre_categoria, descripcion) VALUES ('zz_lectura', 'no debe entrar')",
);
await expectDeniedAs(
  "seguridad: rv_lectura no lee el hash de las cuentas",
  "rv_lectura",
  "SELECT contrasena FROM usuario",
);
await expectDeniedAs(
  "seguridad: rv_lectura no lee la bitácora de verificación",
  "rv_lectura",
  "SELECT huella FROM intento_verificacion_credencial",
);
await expectDeniedAs(
  "seguridad: rv_lectura no ejecuta las funciones de reporte",
  "rv_lectura",
  "SELECT * FROM reporte_afluencia_ruta(CURRENT_DATE, CURRENT_DATE)",
);

await expectDeniedAs(
  "seguridad: rv_analista no puede insertar",
  "rv_analista",
  "INSERT INTO estado (nombre_estado) VALUES ('ZZ')",
);

await expectDeniedAs(
  "seguridad: rv_analista no puede canjear credenciales",
  "rv_analista",
  "CALL canjear_credencial('CR-DEMO-01', 'VAL-001')",
  "permission denied for procedure canjear_credencial",
);

await expectAllowedAs(
  "seguridad: rv_analista lee los reportes",
  "rv_analista",
  "SELECT count(*) FROM reporte_afluencia_ruta(DATE '2026-01-01', DATE '2026-01-31')",
);

await expectAllowedAs(
  "seguridad: rv_admin puede truncar en una transacción",
  "rv_admin",
  "TRUNCATE evaluacion",
);

await expectCount(
  "seguridad: rv_app ejecuta el procedimiento de horarios",
  `SELECT count(*) FROM pg_proc p, pg_roles r
    WHERE p.proname = 'reemplazar_horarios_hito'
      AND r.rolname = 'rv_app'
      AND has_function_privilege(r.rolname, p.oid, 'EXECUTE')`,
  1,
);

await db.exec(await readFile(path.join(root, "db", "04_seguridad.sql"), "utf8"));
pass("seguridad: 04_seguridad.sql se puede aplicar dos veces");

await expectCount("R-05: una promoción activa en el período aparece con cupo y descuento",
  `SELECT count(*) FROM reporte_experiencias_vigentes(
    (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas')::date,
    (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas')::date, 'J-41001010-1')
    WHERE cupo = 8 AND descuento = 10`, 1);
await expectCount("R-05: excluye promociones fuera del período",
  "SELECT count(*) FROM reporte_experiencias_vigentes('2000-01-01','2000-01-02',NULL)", 0);
await expectCount("R-06: agrega calificación, seguridad y comentarios por hito",
  `SELECT count(*) FROM reporte_evaluaciones_seguridad('2000-01-01','2100-01-01','Hito')
    WHERE elemento = 'Museo de Bellas Artes' AND calificacion = 4 AND seguridad = 5
      AND jsonb_array_length(comentarios) = total`, 1);
await expectCount("R-07: relaciona la parada con ubicación y estado de su vía",
  `SELECT count(*) FROM reporte_paradas_operativas('fuera de servicio',NULL)
    WHERE via = 'Camino de la Colonia' AND "estadoVia" = 'cierre total por mantenimiento'
      AND latitud IS NOT NULL AND longitud IS NOT NULL`, 1);
await expectCount("R-08: conserva el comercio cuando no tiene promociones vigentes",
  `SELECT count(*) FROM reporte_comercios_aliados('2000-01-01','gastronomía')
    WHERE comercio = 'Café del Panteón' AND "totalExperiencias" = 0 AND experiencias = '[]'`, 1);

// C-05, C-06 y C-09: consultas complejas de la Primera Entrega.
await expectCount("C-05: la semilla no tiene visitantes con recorrido, paso verificado y evaluación",
  "SELECT count(*) FROM visitantes_actividad_verificada()", 0);
await expectCount("C-06: comercio aliado con una experiencia vigente en la ruta",
  `SELECT count(*) FROM comercios_aliados_en_ruta(
     'Centro Histórico de Caracas','Libertador','Distrito Capital', NULL)
    WHERE razon_social = 'Café del Panteón' AND experiencias_vigentes = 1`, 1);
await expectCount("C-09: experiencia vigente de la ruta en la fecha de hoy",
  `SELECT count(*) FROM experiencias_vigentes_en_ruta(
     'Centro Histórico de Caracas','Libertador','Distrito Capital', NULL)
    WHERE titulo = 'Paseo patrimonial por Caracas'`, 1);
await expectCount("C-09: una fecha fuera de vigencia no devuelve experiencias",
  `SELECT count(*) FROM experiencias_vigentes_en_ruta(
     'Centro Histórico de Caracas','Libertador','Distrito Capital', '2000-01-01')`, 0);
await expectCount("Seguridad: el analista puede ejecutar R-05 a R-08",
  `SELECT count(*) FROM pg_proc WHERE proname IN ('reporte_experiencias_vigentes',
    'reporte_evaluaciones_seguridad','reporte_paradas_operativas','reporte_comercios_aliados')
    AND has_function_privilege('rv_analista',oid,'EXECUTE')`, 4);


const verificacion = await db.query(`SELECT registrar_verificacion_credencial(
  repeat('a',64),'CR-DEMO-04', (SELECT id_emision FROM credencial WHERE codigo='CR-DEMO-04'),NULL) AS resultado`);
if (verificacion.rows[0]?.resultado === "Cancelado") pass("VA-03: reconoce una emisión existente y su estado");
else fail("VA-03: reconoce una emisión existente y su estado", JSON.stringify(verificacion.rows));
await db.exec(`SELECT registrar_verificacion_credencial(repeat('b',64), 'CR-DEMO-04', gen_random_uuid(), NULL)`);
await expectCount("VA-03: registra un identificador de emisión que no coincide",
  "SELECT count(*) FROM intento_verificacion_credencial WHERE huella=repeat('b',64) AND resultado='No encontrada'", 1);
await expectCount("VA-03: la app invoca la función pero no puede reescribir la bitácora",
  `SELECT (has_function_privilege('rv_app','registrar_verificacion_credencial(text,text,uuid,text)','EXECUTE')
    AND NOT has_table_privilege('rv_app','intento_verificacion_credencial','INSERT')
    AND NOT has_table_privilege('rv_app','intento_verificacion_credencial','UPDATE')
    AND NOT has_table_privilege('rv_app','intento_verificacion_credencial','DELETE'))::int`,1);


await expectCount("seguridad: el analista no lee hashes ni cuentas bancarias",
  `SELECT (
    NOT has_column_privilege('rv_analista','usuario','contrasena','SELECT')
    AND NOT has_column_privilege('rv_analista','comercio','cuenta_bancaria','SELECT')
    AND has_column_privilege('rv_analista','usuario','tipo','SELECT')
    AND has_column_privilege('rv_analista','comercio','razon_social','SELECT'))::int`, 1);
await expectCount("seguridad: la app lee el hash para autenticar y conserva la gestión de actores",
  `SELECT (
    has_column_privilege('rv_app','usuario','contrasena','SELECT')
    AND has_column_privilege('rv_app','usuario','contrasena','UPDATE')
    AND has_column_privilege('rv_app','comercio','cuenta_bancaria','SELECT'))::int`, 1);
await expectAllowedAs("seguridad: la app consulta el hash de una cuenta",
  "rv_app", "SELECT contrasena FROM usuario LIMIT 1");
await expectDeniedAs("seguridad: el analista no consulta el hash de una cuenta",
  "rv_analista", "SELECT contrasena FROM usuario LIMIT 1");


await expectCount("VA-04: el analista lee hitos pero no marca visitas",
  `SELECT (has_table_privilege('rv_analista','recorrido_hito','SELECT')
    AND NOT has_function_privilege('rv_analista','marcar_hito_recorrido(text,timestamp,integer,text)','EXECUTE'))::int`, 1);
await expectCount("VA-04: el operador sigue creando recorridos manuales y no puede falsificar el cierre",
  `SELECT (has_column_privilege('rv_app','recorrido','nro_documento','INSERT')
    AND NOT has_column_privilege('rv_app','recorrido','minutos_verificacion','INSERT')
    AND NOT has_column_privilege('rv_app','recorrido','emision_cierre','UPDATE')
    AND NOT has_table_privilege('rv_app','recorrido_hito','UPDATE')
    AND has_function_privilege('rv_app','cerrar_recorrido_guiado(text,timestamp,text,uuid)','EXECUTE'))::int`, 1);

const { rows: cuentasAntes } = await db.query(`
  SELECT rolname, oid::int AS id FROM pg_roles
  WHERE rolname IN ('rv_app','rv_analista','rv_admin') ORDER BY rolname`);
for (const file of scripts) {
  await db.exec(await readFile(path.join(root, "db", file), "utf8"));
}
// Corrección del ERE: el equipamiento de la parada no es un conjunto de columnas
// booleanas sino un atributo multivaluado con dominio cerrado.
await expectCount(
  "corrección ERE: la parada no guarda el equipamiento como columnas booleanas",
  `SELECT count(*)::int FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'parada'
      AND column_name IN ('techo','iluminacion','taquilla','vigilancia',
                          'estacionamiento','bicicletas')`,
  0,
);
await expectCount(
  "corrección ERE: el equipamiento de la parada es un atributo multivaluado",
  `SELECT (to_regclass('public.parada_equipamiento') IS NOT NULL)::int`,
  1,
);

// CRUD de categoría: el borrado está protegido por las claves foráneas de hitos y rutas.
await expectError(
  "categoría: no se elimina si tiene hitos o rutas asociadas",
  `DELETE FROM categoria
    WHERE nombre_categoria = (SELECT nombre_categoria FROM hito_categoria LIMIT 1)`,
  "fk_hito_categoria_categoria",
);

// Participaciones (1,n) del modelo relacional. No están automatizadas con triggers:
// el CRUD crea el padre antes que sus hijos, así que se verifican sobre los datos.
await expectCount(
  "T01: todo estado tiene al menos un municipio en los datos",
  `SELECT count(*)::int FROM estado e
    WHERE NOT EXISTS (SELECT 1 FROM municipio m WHERE m.nombre_estado = e.nombre_estado)`,
  0,
);
await expectCount(
  "T02: todo municipio tiene al menos una parroquia en los datos",
  `SELECT count(*)::int FROM municipio m
    WHERE NOT EXISTS (SELECT 1 FROM parroquia p
                       WHERE (p.nombre_municipio, p.nombre_estado) =
                             (m.nombre_municipio, m.nombre_estado))`,
  0,
);
await expectCount(
  "T03: todo hito tiene al menos una categoría en los datos",
  `SELECT count(*)::int FROM hito h
    WHERE NOT EXISTS (SELECT 1 FROM hito_categoria hc
                       WHERE (hc.nombre_hito, hc.nombre_parroquia, hc.nombre_municipio, hc.nombre_estado) =
                             (h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado))`,
  0,
);

// T01–T03 ahora se automatizan con triggers diferidos al confirmar la transacción.
await expectError(
  "T01/T02: no se puede crear un estado sin municipio",
  `BEGIN;
   INSERT INTO estado (nombre_estado) VALUES ('Estado sin municipio');
   COMMIT;`,
  "t01_t02_participacion_territorio",
);
await expectError(
  "T01/T02: no se puede crear un municipio sin parroquia",
  `BEGIN;
   INSERT INTO municipio (nombre_municipio, nombre_estado)
   VALUES ('Municipio sin parroquia', 'Distrito Capital');
   COMMIT;`,
  "t01_t02_participacion_territorio",
);
await expectError(
  "T03: no se puede crear un hito sin categoría",
  `BEGIN;
   INSERT INTO hito (nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
                     estado_operativo, libre_acceso, latitud, longitud)
   VALUES ('Hito sin categoria', 'Catedral', 'Libertador', 'Distrito Capital',
           'disponible', true, 10.51, -66.91);
   COMMIT;`,
  "t03_hito_categoria",
);

// T08: un mismo hito o parada no se repite dentro del itinerario de una ruta.
await expectError(
  "T08: no se repite una parada en el itinerario",
  `BEGIN;
   INSERT INTO ruta_punto (nombre_ruta, municipio_ruta, estado_ruta, orden, codigo_oficial)
   VALUES ('Centro Histórico de Caracas', 'Libertador', 'Distrito Capital', 10, 'P-001');
   INSERT INTO ruta_punto (nombre_ruta, municipio_ruta, estado_ruta, orden, codigo_oficial)
   VALUES ('Centro Histórico de Caracas', 'Libertador', 'Distrito Capital', 11, 'P-001');
   COMMIT;`,
  "t08_ruta_punto_parada",
);
await expectError(
  "T08: no se repite un hito en el itinerario",
  `BEGIN;
   INSERT INTO ruta_punto (nombre_ruta, municipio_ruta, estado_ruta, orden,
                           nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
   VALUES ('Centro Histórico de Caracas', 'Libertador', 'Distrito Capital', 10,
           'Plaza Bolívar', 'Catedral', 'Libertador', 'Distrito Capital');
   INSERT INTO ruta_punto (nombre_ruta, municipio_ruta, estado_ruta, orden,
                           nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
   VALUES ('Centro Histórico de Caracas', 'Libertador', 'Distrito Capital', 11,
           'Plaza Bolívar', 'Catedral', 'Libertador', 'Distrito Capital');
   COMMIT;`,
  "t08_ruta_punto_hito",
);

// Consultas del enunciado y de la Primera Entrega: C-01, C-03, C-04, C-07, P-09 y P-10.
await expectCount(
  "C-01 y P-10: anclajes_cercanos devuelve el anclaje que alcanza la posición",
  `SELECT count(*)::int FROM anclajes_cercanos(10.5061, -66.9147, 886, NULL)`,
  1,
);
await expectCount(
  "C-01: fuera del radio de activación no hay anclajes",
  `SELECT count(*)::int FROM anclajes_cercanos(10.4000, -66.8000, NULL, NULL)`,
  0,
);
await expectCount(
  "C-03: tiempos_itinerario cubre todos los puntos del itinerario",
  `SELECT (
     (SELECT count(*) FROM tiempos_itinerario('Centro Histórico de Caracas','Libertador','Distrito Capital'))
     = (SELECT count(*) FROM ruta_punto
         WHERE (nombre_ruta, municipio_ruta, estado_ruta) =
               ('Centro Histórico de Caracas','Libertador','Distrito Capital'))
   )::int`,
  1,
);
await expectCount(
  "C-03: el último punto llega a la duración estimada de la ruta",
  `SELECT (
     (SELECT minutos FROM tiempos_itinerario('Centro Histórico de Caracas','Libertador','Distrito Capital')
       ORDER BY orden DESC LIMIT 1)
     = (SELECT duracion_estimada FROM ruta
         WHERE (nombre_ruta, municipio_ruta, estado_ruta) =
               ('Centro Histórico de Caracas','Libertador','Distrito Capital'))
   )::int`,
  1,
);
await expectCount(
  "C-04: incidencias_criticas_de_parada coincide con las activas críticas de su vía",
  `SELECT (
     (SELECT count(*) FROM incidencias_criticas_de_parada('P-001'))
     = (SELECT count(*) FROM incidencia i JOIN parada p ON p.codigo_via = i.codigo_via
         WHERE p.codigo_oficial = 'P-001' AND i.estado = 'Activa' AND i.severidad = 'Crítico')
   )::int`,
  1,
);
await expectCount(
  "C-07: secuencia_origen_destino devuelve el tramo ordenado entre origen y destino",
  `SELECT count(*)::int FROM secuencia_origen_destino(
     'Plaza Bolívar','Catedral','Libertador','Distrito Capital',
     'Panteón Nacional','Altagracia','Libertador','Distrito Capital')`,
  3,
);
await expectCount(
  "P-09: hitos_coordenada_repetida no encuentra coordenadas repetidas en la semilla",
  `SELECT count(*)::int FROM hitos_coordenada_repetida()`,
  0,
);

// Corrección del ERE: el punto de anclaje deja de ser débil y pasa a ser una entidad
// fuerte identificada por su propio código.
await expectCount(
  "corrección ERE: el punto de anclaje es una entidad fuerte con clave propia",
  `SELECT (count(*) = 1)::int FROM information_schema.key_column_usage
    WHERE table_schema = 'public' AND table_name = 'punto_anclaje'
      AND constraint_name = 'pk_punto_anclaje'`,
  1,
);
await expectError(
  "corrección ERE: el código del punto de anclaje no se repite entre hitos",
  `BEGIN;
   INSERT INTO punto_anclaje
     (codigo, nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
      id_recurso_3d, escala, radio_activacion, latitud, longitud, altitud,
      azimut, inclinacion, rotacion)
   VALUES ('PA-01', 'Panteón Nacional', 'Altagracia', 'Libertador', 'Distrito Capital',
           'duplicado-v1', 1.000, 10.00, 10.5128, -66.9074, 893, 0, 0, 0);
   COMMIT;`,
  "pk_punto_anclaje",
);

const { rows: cuentasDespues } = await db.query(`
  SELECT rolname, oid::int AS id FROM pg_roles
  WHERE rolname IN ('rv_app','rv_analista','rv_admin') ORDER BY rolname`);
const nombreReinicio = "reinicio: los cuatro scripts conservan las cuentas y recrean los datos";
const { rows: [reinicio] } = await db.query("SELECT count(*)::int AS hitos FROM hito");
if (JSON.stringify(cuentasAntes) === JSON.stringify(cuentasDespues) && reinicio.hitos === 18) {
  pass(nombreReinicio);
} else {
  fail(nombreReinicio, "cambió la identidad de una cuenta o faltan hitos de prueba");
}

await db.exec(await readFile(path.join(root, "db", "01_drop.sql"), "utf8"));
const { rows: [limpieza] } = await db.query(
  `SELECT (
     (SELECT count(*) FROM pg_tables WHERE schemaname = 'public') = 0
     AND (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
           WHERE n.nspname = 'public') = 0
   )::int AS limpio`);
if (limpieza.limpio) {
  pass("DROP: 01_drop.sql no deja tablas ni funciones en public");
} else {
  fail("DROP: 01_drop.sql no deja tablas ni funciones en public", "quedaron objetos");
}

await db.close();

const failed = results.filter((result) => !result.ok);
for (const result of results) {
  console.log(`${result.ok ? "OK  " : "FAIL"} ${result.name}${result.ok ? "" : ` → ${result.message}`}`);
}
console.log(`\n${results.length - failed.length}/${results.length} comprobaciones OK`);

if (failed.length > 0) {
  process.exitCode = 1;
}
