/**
 * dev:local — arranca la app con PostgreSQL embebido (PGlite en WASM).
 *
 * Sirve para trabajar el backend sin instalar PostgreSQL: crea la base en
 * ./.pglite, aplica db/01_drop.sql + 02_schema.sql + 03_seed.sql + 04_seguridad.sql
 * la primera vez y expone el motor por el puerto 55432 con el protocolo de Postgres.
 * `next dev` se conecta con DATABASE_URL como si fuera un servidor real. PGlite es
 * de un solo usuario, así que este atajo se conecta como postgres.
 *
 * La entrega final usa PostgreSQL instalado; esto es solo el atajo de desarrollo.
 */
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cargarFirmaLocal } from "./firma-local.mjs";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const directorio = path.join(root, ".pglite");
const puerto = Number(process.env.PGLITE_PORT ?? 55432);
const soloVerificar = process.argv.includes("--check");

const db = await PGlite.create(directorio);

const existencia = await db.query(
  "SELECT to_regclass('public.hito') AS tabla, to_regclass('public.hito_horario') AS horarios",
);
if (!existencia.rows[0]?.tabla) {
  for (const archivo of ["01_drop.sql", "02_schema.sql", "03_seed.sql", "04_seguridad.sql"]) {
    await db.exec(await readFile(path.join(root, "db", archivo), "utf8"));
  }
  console.log("Base local creada en .pglite con el esquema y la semilla de db/.");
}

const conteo = await db.query("SELECT count(*)::int AS hitos FROM hito");
console.log(`Hitos en la base local: ${conteo.rows[0]?.hitos ?? 0}`);

if (soloVerificar) {
  await db.close();
  process.exit(0);
}

const firma = await cargarFirmaLocal(directorio);

const server = new PGLiteSocketServer({
  db,
  port: puerto,
  host: "127.0.0.1",
  maxConnections: 10,
});
await server.start();

const databaseUrl = `postgresql://postgres:postgres@127.0.0.1:${puerto}/postgres`;
console.log(`PostgreSQL embebido en ${databaseUrl}`);

const next = spawn(
  process.execPath,
  [path.join(root, "node_modules", "next", "dist", "bin", "next"), "dev"],
  {
    cwd: root,
    env: { ...process.env, DATABASE_URL: databaseUrl, CREDENCIAL_FIRMA_CLAVE: firma },
    stdio: "inherit",
  },
);

let cerrando = false;
async function cerrar(codigo = 0) {
  if (cerrando) return;
  cerrando = true;
  next.kill("SIGTERM");
  await new Promise((resolve) => setTimeout(resolve, 600));
  if (next.exitCode === null) {
    spawn("taskkill", ["/pid", String(next.pid), "/T", "/F"], { stdio: "ignore" });
  }
  await server.stop().catch(() => {});
  await db.close().catch(() => {});
  process.exit(codigo);
}

next.on("exit", (codigo) => {
  void cerrar(codigo ?? 0);
});
process.on("SIGINT", () => void cerrar(0));
process.on("SIGTERM", () => void cerrar(0));
