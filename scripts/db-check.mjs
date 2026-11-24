/**
 * db:check — valida db/01_drop.sql, db/02_schema.sql y db/03_seed.sql contra
 * PostgreSQL real compilado a WebAssembly (PGlite), sin necesidad de un servidor.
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
const scripts = ["01_drop.sql", "02_schema.sql", "03_seed.sql"];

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

for (const file of scripts) {
  const sql = await readFile(path.join(root, "db", file), "utf8");
  await db.exec(sql);
}
pass(`scripts aplicados en orden (${scripts.join(", ")})`);

await expectCount("semilla: 8 hitos", "SELECT count(*) FROM hito", 8);
await expectCount("semilla: 6 categorías", "SELECT count(*) FROM categoria", 6);
await expectCount("semilla: 6 horarios", "SELECT count(*) FROM hito_horario", 6);
await expectCount("semilla: 13 clasificaciones", "SELECT count(*) FROM hito_categoria", 13);
await expectCount("semilla: 2 eventos", "SELECT count(*) FROM evento", 2);
await expectCount("semilla: 2 puntos de anclaje", "SELECT count(*) FROM punto_anclaje", 2);
await expectCount("semilla: 5 vías", "SELECT count(*) FROM via", 5);
await expectCount("semilla: 11 modos permitidos", "SELECT count(*) FROM via_modo_permitido", 11);
await expectCount("semilla: 5 paradas", "SELECT count(*) FROM parada", 5);
await expectCount("semilla: 5 paradas cercanas", "SELECT count(*) FROM parada_cercana_hito", 5);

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

await db.close();

const failed = results.filter((result) => !result.ok);
for (const result of results) {
  console.log(`${result.ok ? "OK  " : "FAIL"} ${result.name}${result.ok ? "" : ` → ${result.message}`}`);
}
console.log(`\n${results.length - failed.length}/${results.length} comprobaciones OK`);

if (failed.length > 0) {
  process.exitCode = 1;
}
