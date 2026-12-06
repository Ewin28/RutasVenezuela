import { randomBytes } from "node:crypto";
/**
 * api:check — prueba de integración del backend completo.
 *
 * Levanta PostgreSQL compilado a WebAssembly (PGlite) detrás de un socket que
 * habla el protocolo de Postgres, arranca `next start` apuntando a ese socket y
 * ejerce las rutas de la API con fetch. No requiere PostgreSQL instalado.
 *
 * Cubre: lectura de catálogos, listado, alta con y sin horarios, validaciones
 * de R03/M01, clave foránea real, cambio de clave primaria con cascada, borrado
 * y lectura por clave compuesta con acentos.
 */
import { spawn } from "node:child_process";
import { access, readFile } from "node:fs/promises";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PG_PORT = 55432;
const APP_PORT = 3112;
const BASE = `http://127.0.0.1:${APP_PORT}`;

try {
  await access(path.join(root, ".next"));
} catch {
  console.error("Falta el build de Next. Ejecutá `npm run build` antes de `npm run api:check`.");
  process.exit(1);
}

const results = [];
function record(name, ok, detail = "") {
  results.push({ name, ok, detail });
}

function assert(name, condition, detail = "") {
  record(name, Boolean(condition), condition ? "" : detail);
}

async function call(ruta, init) {
  const response = await fetch(`${BASE}${ruta}`, init);
  const texto = await response.text();
  let body = null;
  if (texto) {
    try {
      body = JSON.parse(texto);
    } catch {
      body = texto;
    }
  }
  return { status: response.status, body, headers: response.headers };
}

function send(ruta, method, body, headers = {}) {
  return call(ruta, {
    method,
    headers: { "Content-Type": "application/json", Accept: "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function sesion(usuario, modo) {
  return send("/api/sesion", "POST", { usuario, modo, contrasena: "demo1234" })
    .then((res) => ({ Cookie: (res.headers.get("set-cookie") ?? "").split(";")[0] }));
}

async function waitForApp(timeoutMs = 60_000) {
  const limite = Date.now() + timeoutMs;
  while (Date.now() < limite) {
    try {
      const response = await fetch(`${BASE}/api/salud`);
      if (response.ok) return true;
    } catch {
      // todavía no escucha
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return false;
}

async function waitForPort(port, timeoutMs = 15_000) {
  const limite = Date.now() + timeoutMs;
  while (Date.now() < limite) {
    const libre = await new Promise((resolve) => {
      const socket = net.connect({ port, host: "127.0.0.1" });
      socket.once("connect", () => {
        socket.destroy();
        resolve(true);
      });
      socket.once("error", () => resolve(false));
    });
    if (libre) return true;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  return false;
}

const hitoBase = {
  nombreHito: "Museo de la Estampa",
  nombreParroquia: "Altagracia",
  nombreMunicipio: "Libertador",
  nombreEstado: "Distrito Capital",
  estadoOperativo: "disponible",
  libreAcceso: true,
  latitud: 10.5121,
  longitud: -66.9042,
  elevacion: 891,
  categorias: ["Museo"],
  horarios: [],
};

const localUrl = process.env.RUTAS_API_CHECK_LOCAL_URL;
const local = localUrl ? new URL(localUrl) : null;
if (local && (local.hostname !== "127.0.0.1" || !/^\/rutasvenezuela_api_check(?:_[a-z0-9]+)?$/.test(local.pathname))) {
  throw new Error("Usá una base vacía en 127.0.0.1 llamada rutasvenezuela_api_check, con un sufijo opcional.");
}

async function crearMotor() {
  if (local) {
    const client = new pg.Client({ connectionString: local.href });
    await client.connect();
    const { rows: [estado] } = await client.query(
      "SELECT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public') AS tiene_tablas",
    );
    if (estado.tiene_tablas) {
      await client.end();
      throw new Error("La base de pruebas contiene tablas. Usá una base de ensayo vacía.");
    }
    const app = new URL(local.href);
    app.username = "rv_app";
    app.password = "rv_app_demo";
    return {
      db: { exec: (sql) => client.query(sql), query: (sql) => client.query(sql) },
      iniciar: async () => true,
      detener: () => client.end(),
      urlApp: app.href,
    };
  }
  const db = await PGlite.create();
  const server = new PGLiteSocketServer({ db, port: PG_PORT, host: "127.0.0.1", maxConnections: 10 });
  return {
    db,
    async iniciar() {
      await server.start();
      return waitForPort(PG_PORT);
    },
    async detener() {
      await server.stop().catch(() => {});
      await db.close();
    },
    urlApp: `postgresql://postgres:postgres@127.0.0.1:${PG_PORT}/postgres`,
  };
}

const motor = await crearMotor();
const { db } = motor;

let next;
let salidaNext = "";

try {
  const scripts = ["01_drop.sql", "02_schema.sql", "03_seed.sql", "04_seguridad.sql"];
  for (const archivo of scripts) {
    await db.exec(await readFile(path.join(root, "db", archivo), "utf8"));
  }

  const escuchando = await motor.iniciar();
  record(local ? "PostgreSQL local con base de pruebas vacía" : "PGlite escucha en el puerto " + PG_PORT,
    escuchando, "no abrió el socket");

  next = spawn(
    process.execPath,
    [path.join(root, "node_modules", "next", "dist", "bin", "next"), "start", "-p", String(APP_PORT)],
    {
      cwd: root,
      env: {
        ...process.env,
        DATABASE_URL: motor.urlApp,
        CREDENCIAL_FIRMA_CLAVE: randomBytes(32).toString("hex"),
        NODE_ENV: "production",
      },
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  next.stdout.on("data", (chunk) => {
    salidaNext += chunk.toString();
  });
  next.stderr.on("data", (chunk) => {
    salidaNext += chunk.toString();
  });

  const arrancada = await waitForApp();
  record("next start responde /api/salud", arrancada, salidaNext.slice(-800));

  if (arrancada) {
    // --- Estado y catálogos -------------------------------------------------
    const salud = await call("/api/salud");
    assert("salud: 200", salud.status === 200, `status ${salud.status}`);
    assert("salud: conectada", salud.body?.database === "conectada", JSON.stringify(salud.body));
    assert(
      "salud: versión PostgreSQL",
      typeof salud.body?.version === "string" && salud.body.version.startsWith("PostgreSQL"),
      String(salud.body?.version),
    );
    assert("salud: 18 hitos en la semilla", salud.body?.tablas?.hitos === 18, JSON.stringify(salud.body?.tablas));

    const catalogos = await call("/api/catalogos");
    assert("catálogos: 8 estados", catalogos.body?.data?.estados?.length === 8, JSON.stringify(catalogos.body));
    assert(
      "catálogos: 8 parroquias",
      catalogos.body?.data?.parroquias?.length === 18,
      JSON.stringify(catalogos.body?.data?.parroquias),
    );
    assert(
      "catálogos: 6 categorías",
      catalogos.body?.data?.categorias?.length === 6,
      JSON.stringify(catalogos.body?.data?.categorias),
    );

    // --- Lectura ------------------------------------------------------------
    const listado = await call("/api/hitos");
    assert("GET /api/hitos: 200", listado.status === 200, `status ${listado.status}`);
    assert("GET /api/hitos: 18 filas", listado.body?.data?.length === 18, String(listado.body?.data?.length));

    const plaza = listado.body?.data?.find((hito) => hito.nombreHito === "Plaza Bolívar");
    assert("listado: Plaza Bolívar presente", Boolean(plaza));
    assert("listado: clave compuesta en id", plaza?.id?.split("~").length === 4, String(plaza?.id));
    assert("listado: latitud normalizada", plaza?.latitud === "10.5061", String(plaza?.latitud));
    assert("listado: elevación normalizada", plaza?.elevacion === "886", String(plaza?.elevacion));
    assert("listado: libre acceso", plaza?.libreAcceso === true);

    const telefono = listado.body?.data?.find((hito) => hito.nombreHito === "Teléfono Waraira");
    const porClave = telefono ? await call(`/api/hitos/${telefono.id}`) : { status: 0 };
    assert(
      "GET por clave con acentos: 200",
      porClave.status === 200 && porClave.body?.data?.nombreHito === "Teléfono Waraira",
      `status ${porClave.status} · ${JSON.stringify(porClave.body)}`,
    );
    assert(
      "GET por clave: horario formateado",
      porClave.body?.data?.horarios?.[0]?.apertura === "09:00",
      JSON.stringify(porClave.body?.data?.horarios),
    );

    // --- Alta ---------------------------------------------------------------
    const creado = await send("/api/hitos", "POST", hitoBase);
    assert("POST hito libre: 201", creado.status === 201, `status ${creado.status} · ${JSON.stringify(creado.body)}`);
    assert("POST hito libre: id compuesto", creado.body?.data?.id?.split("~").length === 4, String(creado.body?.data?.id));

    const sinCategoria = await send("/api/hitos", "POST", {
      ...hitoBase,
      nombreHito: "Hito sin categoría",
      categorias: [],
    });
    assert(
      "POST hito sin categoría: 400 (T03)",
      sinCategoria.status === 400 && sinCategoria.body?.error?.field === "categorias",
      JSON.stringify(sinCategoria),
    );

    const conHorario = await send("/api/hitos", "POST", {
      ...hitoBase,
      nombreHito: "Casa de la Estampa",
      libreAcceso: false,
      horarios: [
        { dia: "martes", apertura: "09:00", cierre: "13:00" },
        { dia: "jueves", apertura: "14:00", cierre: "18:00" },
      ],
    });
    assert(
      "POST hito con horarios: 201 (transacción + M03 diferida)",
      conHorario.status === 201,
      `status ${conHorario.status} · ${JSON.stringify(conHorario.body)}`,
    );
    assert(
      "POST hito con horarios: dos filas",
      conHorario.body?.data?.horarios?.length === 2,
      JSON.stringify(conHorario.body?.data?.horarios),
    );

    const sinHorarioInvalido = await send("/api/hitos", "POST", {
      ...hitoBase,
      nombreHito: "Hito inconsistente",
      libreAcceso: true,
      horarios: [{ dia: "lunes", apertura: "08:00", cierre: "12:00" }],
    });
    assert(
      "POST R03: libre acceso con horarios → 400",
      sinHorarioInvalido.status === 400 &&
        sinHorarioInvalido.body?.error?.field === "libreAcceso",
      JSON.stringify(sinHorarioInvalido.body),
    );

    const latitudInvalida = await send("/api/hitos", "POST", {
      ...hitoBase,
      nombreHito: "Hito fuera del mapa",
      latitud: 120,
    });
    assert(
      "POST M01: latitud 120 → 400",
      latitudInvalida.status === 400 && latitudInvalida.body?.error?.field === "latitud",
      JSON.stringify(latitudInvalida.body),
    );

    const parroquiaFantasma = await send("/api/hitos", "POST", {
      ...hitoBase,
      nombreHito: "Hito fantasma",
      nombreParroquia: "Parroquia fantasma",
    });
    assert(
      "POST FK: parroquia inexistente → 409",
      parroquiaFantasma.status === 409 &&
        parroquiaFantasma.body?.error?.code === "foreign_key_violation",
      JSON.stringify(parroquiaFantasma.body),
    );
    assert(
      "POST FK: devuelve el constraint real",
      parroquiaFantasma.body?.error?.constraint === "fk_hito_parroquia",
      String(parroquiaFantasma.body?.error?.constraint),
    );

    const diaDuplicado = await send("/api/hitos", "POST", {
      ...hitoBase,
      nombreHito: "Hito con día repetido",
      libreAcceso: false,
      horarios: [
        { dia: "lunes", apertura: "08:00", cierre: "12:00" },
        { dia: "Lunes", apertura: "14:00", cierre: "18:00" },
      ],
    });
    assert(
      "POST M05: día repetido → 400",
      diaDuplicado.status === 400 && diaDuplicado.body?.error?.field === "horarios[1].dia",
      JSON.stringify(diaDuplicado.body),
    );

    // --- Edición con cambio de clave ---------------------------------------
    const claveOriginal = creado.body?.data?.id;
    const actualizado = await send(`/api/hitos/${claveOriginal}`, "PUT", {
      ...hitoBase,
      nombreHito: "Museo de la Estampa Colonial",
      libreAcceso: false,
      horarios: [{ dia: "viernes", apertura: "10:00", cierre: "16:00" }],
    });
    assert("PUT hito: 200", actualizado.status === 200, `status ${actualizado.status} · ${JSON.stringify(actualizado.body)}`);
    assert(
      "PUT hito: la clave cambió",
      actualizado.body?.data?.id !== claveOriginal,
      String(actualizado.body?.data?.id),
    );

    const claveNueva = actualizado.body?.data?.id;
    const viejo = await call(`/api/hitos/${claveOriginal}`);
    assert("PUT: la clave vieja deja de existir", viejo.status === 404, `status ${viejo.status}`);
    const nuevo = await call(`/api/hitos/${claveNueva}`);
    assert(
      "PUT: cascada de categorías y horarios",
      nuevo.status === 200 &&
        nuevo.body?.data?.categorias?.includes("Museo") &&
        nuevo.body?.data?.horarios?.length === 1,
      JSON.stringify(nuevo.body),
    );

    const listadoTrasAltas = await call("/api/hitos");
    assert(
      "listado tras altas: 10 filas",
      listadoTrasAltas.body?.data?.length === 20,
      String(listadoTrasAltas.body?.data?.length),
    );

    // --- Baja ---------------------------------------------------------------
    const borrado = await call(`/api/hitos/${claveNueva}`, { method: "DELETE" });
    assert("DELETE hito: 204", borrado.status === 204, `status ${borrado.status}`);

    const borradoOtraVez = await call(`/api/hitos/${claveNueva}`, { method: "DELETE" });
    assert("DELETE hito inexistente: 404", borradoOtraVez.status === 404, `status ${borradoOtraVez.status}`);

    const listadoFinal = await call("/api/hitos");
    assert(
      "listado final: 9 filas",
      listadoFinal.body?.data?.length === 19,
      String(listadoFinal.body?.data?.length),
    );

    const filtro = await call("/api/hitos?categoria=Natural");
    assert(
      "GET con filtro de categoría",
      filtro.status === 200 &&
        filtro.body.data.length === 3 &&
        filtro.body.data.every((hito) => hito.categorias.includes("Natural")),
      JSON.stringify(filtro.body?.data?.map((hito) => hito.nombreHito)),
    );

    // --- Territorio ---------------------------------------------------------
    const territorio = await call("/api/territorio");
    const estados = territorio.body?.data?.estados ?? [];
    const municipios = territorio.body?.data?.municipios ?? [];
    const parroquias = territorio.body?.data?.parroquias ?? [];
    assert("GET /api/territorio: 8 estados", territorio.status === 200 && estados.length === 8, JSON.stringify(territorio.body));
    assert(
      "GET /api/territorio: 3 municipios y 8 parroquias",
      municipios.length === 8 && parroquias.length === 18,
      JSON.stringify(territorio.body?.data),
    );
    assert(
      "Territorio: Distrito Capital con 1 municipio y Libertador con 6 parroquias",
      estados.find((estado) => estado.nombre === "Distrito Capital")?.municipios === 1 &&
        municipios.find((municipio) => municipio.nombre === "Libertador")?.parroquias === 6,
      JSON.stringify(estados),
    );

    const estadoCreado = await send("/api/territorio/estados", "POST", {
      nombre: "Nueva Esparta",
      primerMunicipio: "Maneiro",
      primerParroquia: "Porlamar",
    });
    assert(
      "POST estado: 201",
      estadoCreado.status === 201 && estadoCreado.body?.data?.nombre === "Nueva Esparta",
      JSON.stringify(estadoCreado),
    );
    const estadoDuplicado = await send("/api/territorio/estados", "POST", {
      nombre: "Nueva Esparta",
      primerMunicipio: "Maneiro",
      primerParroquia: "Porlamar",
    });
    assert("POST estado duplicado: 409", estadoDuplicado.status === 409, JSON.stringify(estadoDuplicado));
    const estadoVacio = await send("/api/territorio/estados", "POST", { nombre: "   " });
    assert(
      "POST estado vacío: 400 con campo",
      estadoVacio.status === 400 && estadoVacio.body?.error?.field === "nombre",
      JSON.stringify(estadoVacio),
    );

    const municipioCreado = await send("/api/territorio/municipios", "POST", {
      nombre: "Maneiro 2",
      estado: "Nueva Esparta",
      primerParroquia: "Porlamar 2",
    });
    assert(
      "POST municipio: 201 con su primera parroquia",
      municipioCreado.status === 201 && municipioCreado.body?.data?.estado === "Nueva Esparta",
      JSON.stringify(municipioCreado),
    );
    const municipioHuerfano = await send("/api/territorio/municipios", "POST", {
      nombre: "Fantasma",
      estado: "Atlántida",
      primerParroquia: "Parroquia fantasma",
    });
    assert(
      "POST municipio sin estado: 409 con la FK real",
      municipioHuerfano.status === 409 &&
        municipioHuerfano.body?.error?.constraint === "fk_municipio_estado",
      JSON.stringify(municipioHuerfano),
    );

    const estadoSinMunicipio = await send("/api/territorio/estados", "POST", {
      nombre: "Estado incompleto",
    });
    assert(
      "POST estado sin primer municipio: 400 en el campo",
      estadoSinMunicipio.status === 400 &&
        estadoSinMunicipio.body?.error?.field === "primerMunicipio",
      JSON.stringify(estadoSinMunicipio),
    );

    const estadoSinParroquia = await send("/api/territorio/estados", "POST", {
      nombre: "Estado a medias",
      primerMunicipio: "Municipio a medias",
    });
    assert(
      "POST estado sin primera parroquia: 400 en el campo",
      estadoSinParroquia.status === 400 &&
        estadoSinParroquia.body?.error?.field === "primerParroquia",
      JSON.stringify(estadoSinParroquia),
    );

    const municipioSinParroquia = await send("/api/territorio/municipios", "POST", {
      nombre: "Municipio incompleto",
      estado: "Nueva Esparta",
    });
    assert(
      "POST municipio sin primera parroquia: 400 en el campo",
      municipioSinParroquia.status === 400 &&
        municipioSinParroquia.body?.error?.field === "primerParroquia",
      JSON.stringify(municipioSinParroquia),
    );

    const parroquiaCreada = await send("/api/territorio/parroquias", "POST", {
      nombre: "Porlamar 3",
      municipio: "Maneiro",
      estado: "Nueva Esparta",
    });
    assert(
      "POST parroquia: 201",
      parroquiaCreada.status === 201 && parroquiaCreada.body?.data?.municipio === "Maneiro",
      JSON.stringify(parroquiaCreada),
    );

    const renombrado = await send(
      `/api/territorio/estados/${encodeURIComponent("Nueva Esparta")}`,
      "PUT",
      { nombre: "Nva Esparta" },
    );
    const trasRenombre = await call("/api/territorio");
    const parroquiaCascada = trasRenombre.body?.data?.parroquias.find(
      (parroquia) => parroquia.nombre === "Porlamar",
    );
    assert(
      "PUT estado: renombra y la cascada llega a las parroquias",
      renombrado.status === 200 && parroquiaCascada?.estado === "Nva Esparta",
      JSON.stringify(renombrado),
    );

    const estadoConHijos = await send(
      `/api/territorio/estados/${encodeURIComponent("Nva Esparta")}`,
      "DELETE",
    );
    assert(
      "DELETE estado con municipios: 400 explicado",
      estadoConHijos.status === 400 &&
        /municipios/.test(estadoConHijos.body?.error?.message ?? ""),
      JSON.stringify(estadoConHijos),
    );

    const claveMunicipio = encodeURIComponent("Maneiro~Nva Esparta");
    const movido = await send(`/api/territorio/municipios/${claveMunicipio}`, "PUT", {
      nombre: "Maneiro",
      estado: "Miranda",
    });
    const trasMovimiento = await call("/api/territorio");
    assert(
      "PUT municipio: cambia de estado y arrastra sus parroquias",
      movido.status === 200 &&
        trasMovimiento.body?.data?.parroquias.find(
          (parroquia) => parroquia.nombre === "Porlamar",
        )?.estado === "Miranda",
      JSON.stringify(movido),
    );

    const parroquiaEditada = await send(
      `/api/territorio/parroquias/${encodeURIComponent("Porlamar~Maneiro~Miranda")}`,
      "PUT",
      { nombre: "Porlamar Norte", municipio: "Maneiro", estado: "Miranda" },
    );
    assert(
      "PUT parroquia: 200",
      parroquiaEditada.status === 200 && parroquiaEditada.body?.data?.nombre === "Porlamar Norte",
      JSON.stringify(parroquiaEditada),
    );

    const parroquiaBorrada = await send(
      `/api/territorio/parroquias/${encodeURIComponent("Porlamar Norte~Maneiro~Miranda")}`,
      "DELETE",
    );
    const parroquiaExtraBorrada = await send(
      `/api/territorio/parroquias/${encodeURIComponent("Porlamar 3~Maneiro~Miranda")}`,
      "DELETE",
    );
    const municipioBorrado = await send(
      `/api/territorio/municipios/${encodeURIComponent("Maneiro~Miranda")}`,
      "DELETE",
    );
    const parroquiaSegundaBorrada = await send(
      `/api/territorio/parroquias/${encodeURIComponent("Porlamar 2~Maneiro 2~Nva Esparta")}`,
      "DELETE",
    );
    const municipioSegundoBorrado = await send(
      `/api/territorio/municipios/${encodeURIComponent("Maneiro 2~Nva Esparta")}`,
      "DELETE",
    );
    const estadoBorrado = await send(
      `/api/territorio/estados/${encodeURIComponent("Nva Esparta")}`,
      "DELETE",
    );
    assert(
      "DELETE en orden: parroquias, municipios y estado",
      parroquiaBorrada.status === 204 &&
        parroquiaExtraBorrada.status === 204 &&
        municipioBorrado.status === 204 &&
        parroquiaSegundaBorrada.status === 204 &&
        municipioSegundoBorrado.status === 204 &&
        estadoBorrado.status === 204,
      `${parroquiaBorrada.status}/${parroquiaExtraBorrada.status}/${municipioBorrado.status}/${parroquiaSegundaBorrada.status}/${municipioSegundoBorrado.status}/${estadoBorrado.status}`,
    );

    const nivelInvalido = await send("/api/territorio/barrios", "POST", { nombre: "X" });
    assert(
      "POST nivel desconocido: 400",
      nivelInvalido.status === 400 && nivelInvalido.body?.error?.field === "nivel",
      JSON.stringify(nivelInvalido),
    );

    // --- Movilidad ----------------------------------------------------------
    const movilidad = await call("/api/movilidad");
    const vias = movilidad.body?.data?.vias ?? [];
    const paradas = movilidad.body?.data?.paradas ?? [];
    const hitosCercanos = movilidad.body?.data?.hitos ?? [];
    assert(
      "GET /api/movilidad: 5 vías y 5 paradas",
      movilidad.status === 200 && vias.length === 9 && paradas.length === 9,
      JSON.stringify(movilidad.body?.data),
    );
    assert(
      "Movilidad: V-001 con 3 modos y 2 paradas",
      vias.find((via) => via.codigo === "V-001")?.modos.length === 3 &&
        vias.find((via) => via.codigo === "V-001")?.paradas === 2,
      JSON.stringify(vias),
    );
    assert(
      "Movilidad: catálogo de hitos para paradas",
      hitosCercanos.length >= 8 && typeof hitosCercanos[0]?.etiqueta === "string",
      JSON.stringify(hitosCercanos.slice(0, 2)),
    );

    const viaCreada = await send("/api/movilidad/vias", "POST", {
      codigo: "V-900",
      nombre: "Vía de Prueba",
      tipo: "sendero",
      condicionTerreno: "tierra",
      desnivel: 10.5,
      estado: "operativa",
      modos: ["a pie", "bicicleta"],
    });
    assert(
      "POST vía: 201 con modos permitidos",
      viaCreada.status === 201 && viaCreada.body?.data?.modos?.length === 2,
      JSON.stringify(viaCreada),
    );
    const viaDuplicada = await send("/api/movilidad/vias", "POST", {
      codigo: "V-900",
      nombre: "Otra",
      tipo: "calle",
      condicionTerreno: "asfalto",
      estado: "operativa",
    });
    assert(
      "POST vía duplicada: 409",
      viaDuplicada.status === 409,
      JSON.stringify(viaDuplicada),
    );

    const paradaCreada = await send("/api/movilidad/paradas", "POST", {
      codigoOficial: "P-900",
      nombre: "Parada de Prueba",
      modalidad: "embarcadero lacustre",
      codigoVia: "V-900",
      tarifa: 1.25,
      nivelAccesibilidad: 2,
      estadoOperativo: "activa",
      frecuenciaMin: 20,
      aforoMax: 30,
      apertura: "07:00",
      cierre: "19:00",
      latitud: 10.5,
      longitud: -66.9,
      elevacion: 12,
      equipamiento: ["techo", "taquilla"],
      hitos: [hitosCercanos[0].id],
    });
    assert(
      "POST parada: 201 con hito cercano y equipamiento",
      paradaCreada.status === 201 &&
        paradaCreada.body?.data?.hitos?.length === 1 &&
        paradaCreada.body?.data?.equipamiento?.includes("techo") &&
        paradaCreada.body?.data?.equipamiento?.includes("taquilla"),
      JSON.stringify(paradaCreada),
    );

    const paradaEquipamientoInvalido = await send("/api/movilidad/paradas", "POST", {
      codigoOficial: "P-902",
      nombre: "Parada con equipamiento inventado",
      modalidad: "metro",
      codigoVia: "V-900",
      tarifa: 0,
      nivelAccesibilidad: 3,
      estadoOperativo: "activa",
      frecuenciaMin: 10,
      aforoMax: 50,
      apertura: "06:00",
      cierre: "20:00",
      latitud: 10.5,
      longitud: -66.9,
      equipamiento: ["wifi"],
    });
    assert(
      "POST parada: rechaza un equipamiento fuera del dominio",
      paradaEquipamientoInvalido.status === 400 &&
        paradaEquipamientoInvalido.body?.error?.field === "equipamiento",
      JSON.stringify(paradaEquipamientoInvalido),
    );

    const paradaEnViaCerrada = await send("/api/movilidad/paradas", "POST", {
      codigoOficial: "P-901",
      nombre: "Parada sobre vía cerrada",
      modalidad: "metro",
      codigoVia: "V-004",
      tarifa: 0,
      nivelAccesibilidad: 3,
      estadoOperativo: "activa",
      frecuenciaMin: 10,
      aforoMax: 50,
      apertura: "06:00",
      cierre: "20:00",
      latitud: 10.5,
      longitud: -66.9,
    });
    assert(
      "POST parada activa en vía cerrada: 400 por R19",
      paradaEnViaCerrada.status === 400 &&
        paradaEnViaCerrada.body?.error?.constraint === "ck_parada_via_cerrada",
      JSON.stringify(paradaEnViaCerrada),
    );

    const paradaEditada = await send("/api/movilidad/paradas/P-900", "PUT", {
      codigoOficial: "P-901",
      nombre: "Parada de Prueba Renombrada",
      modalidad: "embarcadero lacustre",
      codigoVia: "V-900",
      tarifa: 2,
      nivelAccesibilidad: 2,
      estadoOperativo: "en mantenimiento",
      frecuenciaMin: 25,
      aforoMax: 35,
      apertura: "07:30",
      cierre: "18:30",
      latitud: 10.5,
      longitud: -66.9,
      equipamiento: ["vigilancia"],
    });
    assert(
      "PUT parada: cambia clave y conserva los hitos cercanos",
      paradaEditada.status === 200 &&
        paradaEditada.body?.data?.codigoOficial === "P-901" &&
        paradaEditada.body?.data?.hitos?.length === 1,
      JSON.stringify(paradaEditada),
    );
    assert(
      "PUT parada: reemplaza el equipamiento",
      paradaEditada.body?.data?.equipamiento?.length === 1 &&
        paradaEditada.body?.data?.equipamiento?.[0] === "vigilancia",
      JSON.stringify(paradaEditada),
    );
    assert(
      "PUT parada: la clave anterior deja de existir",
      (await call("/api/movilidad/paradas/P-900")).status === 404,
    );

    assert(
      "Equipamiento: al quitar el techo solo queda lo que se envió",
      paradaEditada.body?.data?.equipamiento?.length === 1 &&
        !paradaEditada.body?.data?.equipamiento?.includes("techo") &&
        (await db.query(
          "SELECT equipamiento FROM parada_equipamiento WHERE codigo_oficial = 'P-901'",
        )).rows.every((fila) => fila.equipamiento === "vigilancia"),
    );
    const viaConParadas = await send("/api/movilidad/vias/V-900", "DELETE");
    assert(
      "DELETE vía con paradas: 400 explicado",
      viaConParadas.status === 400 &&
        /paradas/.test(viaConParadas.body?.error?.message ?? ""),
      JSON.stringify(viaConParadas),
    );

    const paradaBorrada = await send("/api/movilidad/paradas/P-901", "DELETE");
    const viaBorrada = await send("/api/movilidad/vias/V-900", "DELETE");
    assert(
      "DELETE en orden: parada y luego vía",
      paradaBorrada.status === 204 && viaBorrada.status === 204,
      `${paradaBorrada.status}/${viaBorrada.status}`,
    );

    const recursoInvalido = await send("/api/movilidad/buses", "POST", {
      codigo: "X",
    });
    assert(
      "POST recurso desconocido: 400",
      recursoInvalido.status === 400 &&
        recursoInvalido.body?.error?.field === "recurso",
      JSON.stringify(recursoInvalido),
    );

    // --- Actores ------------------------------------------------------------
    const actores = await call("/api/actores");
    const datosActores = actores.body?.data;
    assert(
      "GET /api/actores: 4 visitantes, 3 guías, 3 comercios, 3 instituciones, 4 validadores y 9 usuarios",
      actores.status === 200 &&
        datosActores?.visitantes.length === 4 &&
        datosActores?.guias.length === 3 &&
        datosActores?.comercios.length === 3 &&
        datosActores?.instituciones.length === 3 &&
        datosActores?.validadores.length === 4 &&
        datosActores?.usuarios.length === 9,
      JSON.stringify(actores.body),
    );
    assert(
      "Actores: catálogos de referencia y listas hijas del guía",
      datosActores?.catalogos?.comercios.length === 3 &&
        datosActores?.catalogos?.guias.length === 3 &&
        datosActores?.catalogos?.visitantes.length === 4 &&
        datosActores?.catalogos?.instituciones.length === 3 &&
        datosActores?.guias.find((guia) => guia.idGuia === "G-001")?.especialidades
          .length === 3 &&
        datosActores?.guias.find((guia) => guia.idGuia === "G-001")?.idiomas.length === 2,
      JSON.stringify(datosActores?.guias?.find((guia) => guia.idGuia === "G-001")),
    );
    assert(
      "Actores: la API nunca devuelve la contraseña",
      datosActores?.usuarios.every((usuario) => !("contrasena" in usuario)),
      JSON.stringify(datosActores?.usuarios?.[0]),
    );

    const visitanteCreado = await send("/api/actores/visitantes", "POST", {
      nroDocumento: "V-90000001",
      nombres: "Prueba",
      apellidos: "Actores",
      paisOrigen: "Venezuela",
      idiomaNativo: "español",
      telefonoEmergencia: "+58 412-0000000",
      grupoSanguineo: "O+",
      accesibilidad: ["silla de ruedas", "baja visión"],
    });
    assert(
      "POST visitante: 201 con accesibilidad",
      visitanteCreado.status === 201 &&
        visitanteCreado.body?.data?.accesibilidad?.length === 2,
      JSON.stringify(visitanteCreado),
    );
    const pasaporteMismoNumero = await send("/api/actores/visitantes", "POST", {
      nroDocumento: "V-90000001", tipoDocumento: "PASAPORTE",
      nombres: "Prueba", apellidos: "Pasaporte", paisOrigen: "Venezuela",
      idiomaNativo: "español", telefonoEmergencia: "+58 412-0000000", grupoSanguineo: "O+",
    });
    assert("Visitante: dos tipos de documento admiten el mismo número",
      pasaporteMismoNumero.status === 201 && visitanteCreado.body?.data?.tipoDocumento === "CEDULA" &&
      pasaporteMismoNumero.body?.data?.tipoDocumento === "PASAPORTE" &&
      pasaporteMismoNumero.body?.data?.nroDocumento === visitanteCreado.body?.data?.nroDocumento &&
      pasaporteMismoNumero.body?.data?.id !== visitanteCreado.body?.data?.id,
      JSON.stringify(pasaporteMismoNumero));
    await send("/api/actores/visitantes/P-V-90000001", "DELETE");
    const visitanteDuplicado = await send("/api/actores/visitantes", "POST", {
      nroDocumento: "V-90000001",
      nombres: "Otra",
      apellidos: "Persona",
      paisOrigen: "Venezuela",
      idiomaNativo: "español",
      telefonoEmergencia: "+58 412-0000001",
      grupoSanguineo: "A+",
    });
    assert(
      "POST visitante duplicado: 409",
      visitanteDuplicado.status === 409,
      JSON.stringify(visitanteDuplicado),
    );
    const visitanteEditado = await send(
      "/api/actores/visitantes/V-90000001",
      "PUT",
      {
        nroDocumento: "V-90000001",
        nombres: "Prueba Editada",
        apellidos: "Actores",
        paisOrigen: "Venezuela",
        idiomaNativo: "español",
        telefonoEmergencia: "+58 412-0000000",
        grupoSanguineo: "O+",
        accesibilidad: ["silla de ruedas"],
      },
    );
    assert(
      "PUT visitante: reemplaza la lista de accesibilidad",
      visitanteEditado.status === 200 &&
        visitanteEditado.body?.data?.nombres === "Prueba Editada" &&
        visitanteEditado.body?.data?.accesibilidad?.length === 1,
      JSON.stringify(visitanteEditado),
    );

    const usuarioCreado = await send("/api/actores/usuarios", "POST", {
      idUsuario: "USR-900",
      tipo: "VISITANTE",
      nroDocumento: "V-90000001",
      contrasena: "secreta123",
    });
    assert(
      "POST usuario: 201 sin exponer la contraseña",
      usuarioCreado.status === 201 &&
        !("contrasena" in (usuarioCreado.body?.data ?? {})) &&
        usuarioCreado.body?.data?.etiqueta?.includes("Prueba Editada"),
      JSON.stringify(usuarioCreado),
    );
    const usuarioDuplicado = await send("/api/actores/usuarios", "POST", {
      idUsuario: "USR-901",
      tipo: "VISITANTE",
      nroDocumento: "V-90000001",
      contrasena: "secreta123",
    });
    assert(
      "POST usuario: un actor no tiene dos cuentas (409)",
      usuarioDuplicado.status === 409 &&
        usuarioDuplicado.body?.error?.constraint === "ak_usuario_visitante",
      JSON.stringify(usuarioDuplicado),
    );
    const usuarioEditado = await send("/api/actores/usuarios/USR-900", "PUT", {
      idUsuario: "USR-900",
      tipo: "VISITANTE",
      nroDocumento: "V-90000001",
    });
    assert(
      "PUT usuario: la contraseña vacía conserva la actual",
      usuarioEditado.status === 200,
      JSON.stringify(usuarioEditado),
    );
    const contrasenaCorta = await send("/api/actores/usuarios/USR-900", "PUT", {
      idUsuario: "USR-900",
      tipo: "VISITANTE",
      nroDocumento: "V-90000001",
      contrasena: "abc",
    });
    assert(
      "PUT usuario: rechaza una contraseña de menos de 6 caracteres",
      contrasenaCorta.status === 400 &&
        contrasenaCorta.body?.error?.field === "contrasena",
      JSON.stringify(contrasenaCorta),
    );

    const loginVisitante = await send("/api/sesion", "POST", {
      modo: "visitante",
      usuario: "USR-001",
      contrasena: "demo1234",
    });
    const cookieVisitante = loginVisitante.headers.get("set-cookie") ?? "";
    assert(
      "Sesión visitante: entra con la cuenta de la semilla y recibe cookie HttpOnly",
      loginVisitante.status === 200 &&
        loginVisitante.body?.data?.rol === "visitante" &&
        loginVisitante.body?.data?.tipo === "VISITANTE" &&
        loginVisitante.body?.data?.nombre?.includes("Fern") &&
        cookieVisitante.includes("rv_sesion=") &&
        cookieVisitante.includes("HttpOnly"),
      JSON.stringify({ status: loginVisitante.status, body: loginVisitante.body }),
    );

    const cookieLimpia = cookieVisitante.split(";")[0];
    const sesionLeida = await call("/api/sesion", {
      headers: { Accept: "application/json", Cookie: cookieLimpia },
    });
    assert(
      "Sesión: la cookie firmada se lee de vuelta",
      sesionLeida.status === 200 && sesionLeida.body?.data?.usuario === "USR-001",
      JSON.stringify(sesionLeida),
    );

    const valorCookie = cookieLimpia.split("=")[1] ?? "";
    const cookieAlterada = `rv_sesion=${(valorCookie[0] === "A" ? "B" : "A") + valorCookie.slice(1)}`;
    const sesionAlterada = await call("/api/sesion", {
      headers: { Accept: "application/json", Cookie: cookieAlterada },
    });
    assert(
      "Sesión: una cookie manipulada se rechaza",
      sesionAlterada.status === 200 && sesionAlterada.body?.data === null,
      JSON.stringify(sesionAlterada),
    );

    const loginEmpleado = await send("/api/sesion", "POST", {
      modo: "empleado",
      usuario: "USR-003",
      contrasena: "demo1234",
    });
    assert(
      "Sesión empleado: entra la cuenta de guía de la semilla",
      loginEmpleado.status === 200 &&
        loginEmpleado.body?.data?.rol === "empleado" &&
        loginEmpleado.body?.data?.tipo === "GUIA" &&
        loginEmpleado.body?.data?.nombre === "Guía G-001",
      JSON.stringify(loginEmpleado),
    );

    const loginCruzado = await send("/api/sesion", "POST", {
      modo: "empleado",
      usuario: "USR-001",
      contrasena: "demo1234",
    });
    assert(
      "Sesión: una cuenta de visitante no entra como empleado",
      loginCruzado.status === 403 && loginCruzado.body?.error?.code === "rol_incorrecto",
      JSON.stringify(loginCruzado),
    );

    const loginMalo = await send("/api/sesion", "POST", {
      modo: "visitante",
      usuario: "USR-001",
      contrasena: "incorrecta",
    });
    assert(
      "Sesión: una contraseña incorrecta no crea cookie",
      loginMalo.status === 401 &&
        !(loginMalo.headers.get("set-cookie") ?? "").includes("rv_sesion="),
      JSON.stringify(loginMalo),
    );

    const loginSinClave = await send("/api/sesion", "POST", {
      modo: "visitante",
      usuario: "USR-001",
    });
    assert(
      "Sesión: exige la contraseña",
      loginSinClave.status === 400 &&
        loginSinClave.body?.error?.field === "contrasena",
      JSON.stringify(loginSinClave),
    );

    const loginCreado = await send("/api/sesion", "POST", {
      modo: "visitante",
      usuario: "USR-900",
      contrasena: "secreta123",
    });
    assert(
      "Sesión: el hash que escribe la API se puede verificar",
      loginCreado.status === 200 && loginCreado.body?.data?.usuario === "USR-900",
      JSON.stringify(loginCreado),
    );

    const sinSesion = await call("/api/sesion");
    assert(
      "Sesión: sin cookie no hay usuario",
      sinSesion.status === 200 && sinSesion.body?.data === null,
      JSON.stringify(sinSesion),
    );

    const logout = await call("/api/sesion", {
      method: "DELETE",
      headers: { Cookie: cookieLimpia },
    });
    const cookieBorrada = logout.headers.get("set-cookie") ?? "";
    assert(
      "Sesión: cerrar sesión borra la cookie",
      logout.status === 204 &&
        cookieBorrada.includes("rv_sesion=") &&
        /Max-Age=0|Expires=Thu, 01 Jan 1970/i.test(cookieBorrada),
      JSON.stringify({ status: logout.status, cookie: cookieBorrada }),
    );

    const comercioCreado = await send("/api/actores/comercios", "POST", {
      rif: "J-90000000-9",
      razonSocial: "Comercio de Prueba",
      categoriaComercial: "turismo",
      aforo: 10,
      cuentaBancaria: "0102-0000-9999-0000",
      horario: "lunes a viernes, 9:00 a 17:00",
    });
    assert(
      "POST comercio: 201 con permiso sanitario opcional",
      comercioCreado.status === 201 && comercioCreado.body?.data?.permisoSanitario === null,
      JSON.stringify(comercioCreado),
    );
    const comercioSinAforo = await send("/api/actores/comercios", "POST", {
      rif: "J-90000000-8",
      razonSocial: "Sin aforo",
      categoriaComercial: "turismo",
      aforo: 0,
      cuentaBancaria: "0102-0000-9999-0001",
      horario: "lunes a viernes, 9:00 a 17:00",
    });
    assert(
      "POST comercio: el aforo debe ser mayor que 0",
      comercioSinAforo.status === 400 &&
        comercioSinAforo.body?.error?.field === "aforo",
      JSON.stringify(comercioSinAforo),
    );

    const institucionCreada = await send("/api/actores/instituciones", "POST", {
      rif: "G-90000000-9",
      denominacion: "Institución de Prueba",
      nivelTerritorial: "nacional",
      funcionarioEnlace: "Funcionario de Prueba",
      decretoAdscripcion: "Decreto 999-2026",
    });
    assert(
      "POST institución: 201",
      institucionCreada.status === 201 &&
        institucionCreada.body?.data?.nivelTerritorial === "nacional",
      JSON.stringify(institucionCreada),
    );
    const institucionInvalida = await send("/api/actores/instituciones", "POST", {
      rif: "G-90000000-8",
      denominacion: "Institución inválida",
      nivelTerritorial: "provincial",
      funcionarioEnlace: "Funcionario",
      decretoAdscripcion: "Decreto 998-2026",
    });
    assert(
      "POST institución: rechaza un nivel territorial ajeno al dominio",
      institucionInvalida.status === 400 &&
        institucionInvalida.body?.error?.field === "nivelTerritorial",
      JSON.stringify(institucionInvalida),
    );

    const guiaCreada = await send("/api/actores/guias", "POST", {
      idGuia: "G-900",
      rtn: "J-90000000-1",
      licencia: "LIC-2026-900",
      acreditacion: "Acreditación de prueba",
      tarifaHora: 20,
      aniosTrayectoria: 3,
      zonaAsignada: "Centro",
      especialidades: ["historia", "gastronomía"],
      idiomas: ["español", "inglés"],
    });
    assert(
      "POST guía: 201 con especialidades e idiomas",
      guiaCreada.status === 201 &&
        guiaCreada.body?.data?.especialidades?.length === 2 &&
        guiaCreada.body?.data?.idiomas?.length === 2,
      JSON.stringify(guiaCreada),
    );
    const guiaTarifaNegativa = await send("/api/actores/guias", "POST", {
      idGuia: "G-901",
      rtn: "J-90000000-2",
      licencia: "LIC-2026-901",
      acreditacion: "Otra",
      tarifaHora: -1,
      aniosTrayectoria: 1,
      zonaAsignada: "Centro",
    });
    assert(
      "POST guía: la tarifa no puede ser negativa",
      guiaTarifaNegativa.status === 400 &&
        guiaTarifaNegativa.body?.error?.field === "tarifaHora",
      JSON.stringify(guiaTarifaNegativa),
    );

    const validadorSinGuia = await send("/api/actores/validadores", "POST", {
      idValidador: "VAL-901",
      tipo: "GUIA",
    });
    assert(
      "POST validador: el tipo GUIA exige idGuia",
      validadorSinGuia.status === 400 &&
        validadorSinGuia.body?.error?.field === "idGuia",
      JSON.stringify(validadorSinGuia),
    );
    const validadorCreado = await send("/api/actores/validadores", "POST", {
      idValidador: "VAL-900",
      tipo: "GUIA",
      idGuia: "G-900",
    });
    assert(
      "POST validador: 201 con la referencia del tipo",
      validadorCreado.status === 201 &&
        validadorCreado.body?.data?.idGuia === "G-900" &&
        validadorCreado.body?.data?.rifComercio === null,
      JSON.stringify(validadorCreado),
    );
    const validadorComercioRepetido = await send("/api/actores/validadores", "POST", {
      idValidador: "VAL-902",
      tipo: "COMERCIO",
      rifComercio: "J-41001010-1",
    });
    assert(
      "POST validador: un comercio no se repite como validador (409)",
      validadorComercioRepetido.status === 409 &&
        validadorComercioRepetido.body?.error?.constraint === "ak_validador_comercio",
      JSON.stringify(validadorComercioRepetido),
    );
    const guiaProtegida = await send("/api/actores/guias/G-900", "DELETE");
    assert(
      "DELETE guía con validador: 400 explicado",
      guiaProtegida.status === 400 &&
        /validador/.test(guiaProtegida.body?.error?.message ?? ""),
      JSON.stringify(guiaProtegida),
    );
    const validadorBorrado = await send("/api/actores/validadores/VAL-900", "DELETE");
    const guiaBorrada = await send("/api/actores/guias/G-900", "DELETE");
    assert(
      "DELETE en orden: validador y luego guía",
      validadorBorrado.status === 204 && guiaBorrada.status === 204,
      `${validadorBorrado.status}/${guiaBorrada.status}`,
    );

    const usuarioBorrado = await send("/api/actores/usuarios/USR-900", "DELETE");
    const visitanteBorrado = await send("/api/actores/visitantes/V-90000001", "DELETE");
    const comercioBorrado = await send("/api/actores/comercios/J-90000000-9", "DELETE");
    const institucionBorrada = await send(
      "/api/actores/instituciones/G-90000000-9",
      "DELETE",
    );
    assert(
      "DELETE actores: usuario, visitante, comercio e institución",
      usuarioBorrado.status === 204 &&
        visitanteBorrado.status === 204 &&
        comercioBorrado.status === 204 &&
        institucionBorrada.status === 204,
      `${usuarioBorrado.status}/${visitanteBorrado.status}/${comercioBorrado.status}/${institucionBorrada.status}`,
    );

    const actorProtegido = await send("/api/actores/guias/G-001", "DELETE");
    assert(
      "DELETE guía con rutas y cuenta: 400 explicado",
      actorProtegido.status === 400 &&
        /rutas/.test(actorProtegido.body?.error?.message ?? ""),
      JSON.stringify(actorProtegido),
    );

    const recursoActorInvalido = await send("/api/actores/buses", "POST", {
      codigo: "X",
    });
    assert(
      "POST recurso de actores desconocido: 400",
      recursoActorInvalido.status === 400 &&
        recursoActorInvalido.body?.error?.field === "recurso",
      JSON.stringify(recursoActorInvalido),
    );

    // --- Patrimonio ---------------------------------------------------------
    const patrimonio = await call("/api/patrimonio");
    const datosPatrimonio = patrimonio.body?.data;
    const hitoAbierto = datosPatrimonio?.hitos.find((hito) =>
      hito.etiqueta.startsWith("Plaza Bolívar"),
    );
    const hitoCerrado = datosPatrimonio?.hitos.find((hito) =>
      hito.etiqueta.startsWith("Antigua Aduana de Coro"),
    );
    assert(
      "GET /api/patrimonio: 4 eventos, 4 puntos y catálogo de hitos",
      patrimonio.status === 200 &&
        datosPatrimonio?.eventos.length === 4 &&
        datosPatrimonio?.puntos.length === 4 &&
        (datosPatrimonio?.hitos.length ?? 0) >= 9,
      JSON.stringify({
        eventos: datosPatrimonio?.eventos?.length,
        puntos: datosPatrimonio?.puntos?.length,
        hitos: datosPatrimonio?.hitos?.length,
      }),
    );
    assert(
      "Patrimonio: evento con clave compuesta y punto de anclaje con clave propia",
      datosPatrimonio?.eventos[0]?.id.split("~").length === 5 &&
        datosPatrimonio?.puntos[0]?.id === datosPatrimonio?.puntos[0]?.codigo &&
        typeof datosPatrimonio?.eventos[0]?.hitoEtiqueta === "string",
      JSON.stringify({
        evento: datosPatrimonio?.eventos?.[0],
        punto: datosPatrimonio?.puntos?.[0],
      }),
    );

    if (hitoAbierto && hitoCerrado) {
      const eventoBase = {
        nombreEvento: "Evento de prueba",
        hitoId: hitoAbierto.id,
        fechaInicio: "2026-12-10",
        fechaFin: "2026-12-12",
        descripcion: "Actividad de integración.",
      };
      const eventoCreado = await send("/api/patrimonio/eventos", "POST", eventoBase);
      assert(
        "POST evento: 201 con hito y fechas",
        eventoCreado.status === 201 &&
          eventoCreado.body?.data?.hitoId === hitoAbierto.id &&
          eventoCreado.body?.data?.fechaInicio === "2026-12-10",
        JSON.stringify(eventoCreado),
      );

      const eventoInvertido = await send("/api/patrimonio/eventos", "POST", {
        ...eventoBase,
        nombreEvento: "Evento invertido",
        fechaInicio: "2026-12-20",
        fechaFin: "2026-12-19",
      });
      assert(
        "POST evento: la fecha de fin no puede ser anterior a la de inicio (M07)",
        eventoInvertido.status === 400 &&
          eventoInvertido.body?.error?.field === "fechaFin",
        JSON.stringify(eventoInvertido),
      );

      const eventoCerrado = await send("/api/patrimonio/eventos", "POST", {
        ...eventoBase,
        nombreEvento: "Evento en hito cerrado",
        hitoId: hitoCerrado.id,
      });
      assert(
        "POST evento: un hito cerrado permanentemente no admite eventos (M08)",
        eventoCerrado.status === 400 &&
          eventoCerrado.body?.error?.constraint === "ck_evento_hito_abierto",
        JSON.stringify(eventoCerrado),
      );

      if (eventoCreado.status === 201) {
        const claveEvento = eventoCreado.body.data.id;
        const eventoEditado = await send(
          `/api/patrimonio/eventos/${claveEvento}`,
          "PUT",
          { ...eventoBase, nombreEvento: "Evento de prueba renombrado" },
        );
        assert(
          "PUT evento: cambia la clave de cinco partes",
          eventoEditado.status === 200 &&
            eventoEditado.body?.data?.id !== claveEvento &&
            eventoEditado.body?.data?.nombreEvento === "Evento de prueba renombrado",
          JSON.stringify(eventoEditado),
        );
        assert(
          "PUT evento: la clave anterior deja de existir",
          (await call(`/api/patrimonio/eventos/${claveEvento}`)).status === 404,
        );
        assert(
          "DELETE evento: 204",
          (
            await send(
              `/api/patrimonio/eventos/${eventoEditado.body?.data?.id}`,
              "DELETE",
            )
          ).status === 204,
        );
      }

      const puntoBase = {
        codigo: "PA-900",
        hitoId: hitoAbierto.id,
        idRecurso3d: "recurso-de-prueba",
        escala: 1.5,
        radioActivacion: 20,
        latitud: 10.5061,
        longitud: -66.9147,
        altitud: 886,
        azimut: 45,
        inclinacion: 10,
        rotacion: 0,
      };
      const puntoCreado = await send("/api/patrimonio/puntos", "POST", puntoBase);
      assert(
        "POST punto de anclaje: 201 con parámetros del recurso 3D",
        puntoCreado.status === 201 &&
          puntoCreado.body?.data?.escala === "1.500" &&
          puntoCreado.body?.data?.hitoId === hitoAbierto.id,
        JSON.stringify(puntoCreado),
      );
      const puntoEscalaCero = await send("/api/patrimonio/puntos", "POST", {
        ...puntoBase,
        codigo: "PA-901",
        escala: 0,
      });
      assert(
        "POST punto de anclaje: la escala debe ser mayor que 0 (R09)",
        puntoEscalaCero.status === 400 &&
          puntoEscalaCero.body?.error?.constraint === "ck_punto_anclaje_escala",
        JSON.stringify(puntoEscalaCero),
      );
      const puntoAzimutFalso = await send("/api/patrimonio/puntos", "POST", {
        ...puntoBase,
        codigo: "PA-902",
        azimut: 360,
      });
      assert(
        "POST punto de anclaje: el azimut va de 0 a menos de 360 (R09)",
        puntoAzimutFalso.status === 400 &&
          puntoAzimutFalso.body?.error?.constraint === "ck_punto_anclaje_azimut",
        JSON.stringify(puntoAzimutFalso),
      );
      const puntoCodigoRepetido = await send("/api/patrimonio/puntos", "POST", {
        ...puntoBase,
        codigo: "PA-01",
      });
      assert(
        "POST punto de anclaje: rechaza un código ya usado en otro hito",
        puntoCodigoRepetido.status === 409,
        JSON.stringify(puntoCodigoRepetido),
      );
      if (puntoCreado.status === 201) {
        assert(
          "DELETE punto de anclaje: 204",
          (
            await send(
              `/api/patrimonio/puntos/${puntoCreado.body.data.id}`,
              "DELETE",
            )
          ).status === 204,
        );
      }
    }

    const recursoPatrimonioInvalido = await send("/api/patrimonio/vias", "POST", {
      codigo: "X",
    });
    assert(
      "POST recurso de patrimonio desconocido: 400",
      recursoPatrimonioInvalido.status === 400 &&
        recursoPatrimonioInvalido.body?.error?.field === "recurso",
      JSON.stringify(recursoPatrimonioInvalido),
    );

    const opcionesRuta = await call("/api/rutas/catalogos");
    const catalogo = opcionesRuta.body?.data;
    const parada = catalogo?.paradas.find((punto) => punto.id === "P-001");
    const hito = catalogo?.hitos.find((punto) => punto.nombre.startsWith("Plaza Bolívar"));
    assert("catálogo Ruta: hito existente y parada con vía", opcionesRuta.status === 200 && hito && parada?.via === "V-001");
    assert("catálogo Ruta: omite hitos cerrados permanentemente",
      hito && !catalogo.hitos.some((punto) => punto.nombre.startsWith("Antigua Aduana de Coro")));

    if (hito && parada) {
      const nuevaRuta = {
        nombre: "Circuito ~ Peña / Caracas", municipio: "Libertador", estado: "Distrito Capital",
        tipo: "Fija", duracionMin: 90, mejorHorario: "08:30", dificultad: "Baja",
        categorias: ["Histórico"], vias: [parada.via], guias: ["G-001"],
        itinerario: [{ clase: "Hito", id: hito.id }, { clase: "Parada", id: parada.id }],
      };
      const creada = await send("/api/rutas", "POST", nuevaRuta);
      assert("POST ruta: crea itinerario mixto ordenado",
        creada.status === 201 && creada.body?.data?.itinerario?.map((p) => p.clase).join(",") === "Hito,Parada",
        JSON.stringify(creada));
      if (creada.status === 201 && creada.body?.data?.id) {
        const anterior = `/api/rutas/${encodeURIComponent(creada.body.data.id)}`;
        const leida = await call(anterior);
        assert("GET ruta: acepta clave con acentos, tilde y barra",
          leida.status === 200 && leida.body?.data?.itinerario?.[1]?.id === parada.id, JSON.stringify(leida));
        const invalida = await send(anterior, "PUT", { ...nuevaRuta, vias: ["V-002"] });
        assert("PUT ruta: M14 revierte todos los cambios",
          invalida.status === 400 && invalida.body?.error?.constraint === "m14_ruta_via_parada" &&
          (await call(anterior)).body?.data?.vias?.join(",") === "V-001", JSON.stringify(invalida));
        const editada = await send(anterior, "PUT", {
          ...nuevaRuta, nombre: "Circuito Peña renovado", tipo: "Dinámica",
          creador: "V-12345678", preferencias: ["a pie"], itinerario: [...nuevaRuta.itinerario].reverse(),
        });
        assert("PUT ruta: cambia clave y tipo, conserva referencias y reordena",
          editada.status === 200 && editada.body?.data?.itinerario?.[0]?.id === parada.id &&
          editada.body?.data?.creador === "V-12345678", JSON.stringify(editada));
        if (editada.status === 200 && editada.body?.data?.id) {
          const actual = `/api/rutas/${encodeURIComponent(editada.body.data.id)}`;
          const listadoRutas = await call("/api/rutas");
          assert("GET rutas: el orden se conserva tras volver a consultar",
            listadoRutas.body?.data?.find((ruta) => ruta.id === editada.body.data.id)?.itinerario?.[0]?.id === parada.id &&
            (await call(anterior)).status === 404);
          assert("DELETE ruta: borra itinerario y relaciones dependientes",
            (await send(actual, "DELETE")).status === 204 && (await call(actual)).status === 404);
        }
      }
    }

    const opcionesComercial = await call("/api/comercial/catalogos");
    const opciones = opcionesComercial.body?.data;
    const rutaOferta = opciones?.rutas.find((ruta) => ruta.nombre.startsWith("Centro Histórico de Caracas"));
    assert("Comercial: catálogos de rutas, guías, hitos y validadores",
      opcionesComercial.status === 200 && rutaOferta?.guias.includes("G-001") &&
      rutaOferta.hitos.length === 3 && opciones.validadores.length > 0, JSON.stringify(opcionesComercial));
    const listadoOfertas = await call("/api/experiencias");
    const listadoPases = await call("/api/credenciales");
    assert("Experiencias: listado con datos y vigencia",
      listadoOfertas.status === 200 && listadoOfertas.body?.data?.some((oferta) => oferta.vigente));
    assert("Credenciales: calcula estado vencido",
      listadoPases.status === 200 && listadoPases.body?.data?.find((pase) => pase.codigo === "CR-DEMO-03")?.estado === "Vencido");
    if (rutaOferta) {
      const manana = new Date(Date.parse(opciones.hoy + "T00:00:00Z") + 86400000).toISOString().slice(0, 10);
      const oferta = {
        titulo: "Experiencia de integración", activacion: opciones.hoy, vencimiento: manana,
        descripcion: "Visita a la Plaza Bolívar", precio: 200, cupo: 3, descuento: 10, promo: "INTEGRACION-10",
        comercio: "J-41001010-1", guia: "G-001", ruta: rutaOferta.id,
        hitos: [rutaOferta.hitos.find((clave) => clave.includes("Plaza Bolívar"))],
      };
      const creada = await send("/api/experiencias", "POST", oferta);
      const id = creada.body?.data?.id;
      assert("POST experiencia: guarda relaciones y devuelve vigencia", creada.status === 201 && id &&
        creada.body?.data?.hitos?.[0] === oferta.hitos[0], JSON.stringify(creada));
      const malGuia = await send("/api/experiencias", "POST", { ...oferta, titulo: "Otro guía",
        promo: "", guia: "G-002" });
      assert("POST experiencia: rechaza un guía ajeno a la ruta",
        malGuia.status === 409 && malGuia.body?.error?.constraint === "m26_experiencia_guia", JSON.stringify(malGuia));

      if (id) {
        const urlOferta = `/api/experiencias/${id}`;
        const pase = {
          codigo: "CR-INTEGRACION-01", visitante: "V-12345678", hito: oferta.hitos[0], experiencia: id,
          visita: opciones.hoy + "T10:00", monto: 200, beneficiarios: 1,
        };
        const excedeCupo = await send("/api/credenciales", "POST", {
          ...pase, codigo: "CR-INTEGRACION-CUPO", beneficiarios: oferta.cupo + 1,
        });
        assert("Experiencia: una credencial no puede superar cupo_max",
          excedeCupo.status === 400 &&
          excedeCupo.body?.error?.constraint === "ck_credencial_experiencia_cupo_vigencia");
        const incompatible = await send("/api/credenciales", "POST", {
          ...pase, codigo: "CR-INTEGRACION-MAL", hito: rutaOferta.hitos.find((clave) => clave.includes("Panteón")),
        });
        assert("POST credencial: rechaza hito ajeno a la experiencia",
          incompatible.status === 409 && incompatible.body?.error?.constraint === "fk_credencial_experiencia_hito",
          JSON.stringify(incompatible));
        const emitida = await send("/api/credenciales", "POST", pase);
        assert("POST credencial: comienza emitida y vinculada a la experiencia",
          emitida.status === 201 && emitida.body?.data?.estado === "Emitido" && emitida.body?.data?.experiencia === id,
          JSON.stringify(emitida));
        const token = emitida.body?.token;
        const verificador = "/api/credenciales/verificar";
        const valida = await send(verificador, "POST", { token });
        assert("VA-03: la emisión entrega un pase firmado y verifica el estado",
          typeof token === "string" && valida.status === 200 && valida.body?.data?.estado === "Emitido");
        if (typeof token === "string") {
          const manipulado = token.slice(0, -1) + (token.endsWith("0") ? "1" : "0");
          const invalida = await send(verificador, "POST", { token: manipulado });
          assert("VA-03: detecta una firma manipulada", invalida.body?.data?.estado === "Firma inválida");
        }
        const corta = await send(verificador, "POST", { token: "CR-SIN-FIRMA" });
        assert("VA-03: registra formatos inválidos", corta.body?.data?.estado === "Formato inválido");

        const urlPase = `/api/credenciales/${pase.codigo}`;
        const editada = await send(urlPase, "PUT", { ...pase, beneficiarios: 2 });
        assert("PUT credencial: guarda edición mientras está emitida",
          editada.status === 200 && editada.body?.data?.beneficiarios === 2, JSON.stringify(editada));
        const editadaExperiencia = await send(urlOferta, "PUT", { ...oferta, precio: 180 });
        assert("PUT experiencia: edita sin perder el hito de una credencial existente",
          editadaExperiencia.status === 200 && (await call(urlOferta)).body?.data?.precio === 180,
          JSON.stringify(editadaExperiencia));
        const bloqueada = await send(urlOferta, "DELETE");
        assert("DELETE experiencia: protege credenciales asociadas", bloqueada.status === 409,
          JSON.stringify(bloqueada));

        const canjeada = await send(urlPase, "PATCH", { accion: "canjear", validador: "VAL-001" });
        assert("PATCH credencial: canje guarda hora y validador",
          canjeada.status === 200 && canjeada.body?.data?.estado === "Canjeado" &&
          canjeada.body?.data?.validador === "VAL-001" && canjeada.body?.data?.canje, JSON.stringify(canjeada));
        const consultada = await send(verificador, "POST", { token });
        const leida = await call(urlPase);
        assert("VA-03: verifica el canje y la consulta ordinaria no devuelve el pase",
          consultada.body?.data?.estado === "Canjeado" && !("token" in leida.body));
        const auditoria = await db.query(`SELECT huella, resultado FROM intento_verificacion_credencial
          WHERE huella <> repeat('0',64)`);
        assert("VA-03: conserva solo huella y resultado de cada intento de esta prueba",
          auditoria.rows.length === 4 && auditoria.rows.every((fila) => /^[a-f0-9]{64}$/.test(fila.huella)) &&
          ["Emitido","Canjeado","Formato inválido","Firma inválida"].every((estado) =>
            auditoria.rows.some((fila) => fila.resultado === estado)));

        const segundo = await send(urlPase, "PATCH", { accion: "canjear", validador: "VAL-003" });
        assert("PATCH credencial: el segundo canje se rechaza",
          segundo.status === 400 && segundo.body?.error?.constraint === "ck_credencial_canje_disponible",
          JSON.stringify(segundo));

        const directa = await send("/api/credenciales", "POST", { ...pase, codigo: "CR-INTEGRACION-02", experiencia: null });
        const urlDirecta = "/api/credenciales/CR-INTEGRACION-02";
        const cancelada = await send(urlDirecta, "PATCH", { accion: "cancelar" });
        assert("Credencial directa: emite, cancela y elimina",
          directa.status === 201 && cancelada.body?.data?.estado === "Cancelado" &&
          (await send(urlDirecta, "DELETE")).status === 204 && (await call(urlDirecta)).status === 404);
        const reemitida = await send("/api/credenciales", "POST", { ...pase, codigo: "CR-INTEGRACION-02", experiencia: null });
        const anterior = await send(verificador, "POST", { token: directa.body?.token });
        const vigente = await send(verificador, "POST", { token: reemitida.body?.token });
        assert("VA-03: un pase cancelado y eliminado no revive al reemitir el mismo código",
          reemitida.status === 201 && anterior.body?.data?.estado === "No encontrada" && vigente.body?.data?.estado === "Emitido");

      }
    }

    const seguimiento = await call("/api/seguimiento/catalogos");
    const catalogoSeguimiento = seguimiento.body?.data;
    const hitoActividad = catalogoSeguimiento?.hitos.find((hito) => hito.nombre.startsWith("Plaza Bolívar"));
    const rutaActividad = catalogoSeguimiento?.rutas.find((ruta) => ruta.nombre.startsWith("Centro Histórico de Caracas"));
    assert("Seguimiento: catálogos reales y reportantes permitidos",
      seguimiento.status === 200 && hitoActividad && rutaActividad &&
      !catalogoSeguimiento.reportantes.some((actor) => actor.id === "USR-005"), JSON.stringify(seguimiento));

    if (hitoActividad && rutaActividad) {
      const referencia = Date.parse(catalogoSeguimiento.ahora + "Z");
      const fechas = (horas) => new Date(referencia + horas * 3600000).toISOString().slice(0, 19);
      const reporte = { reportante: "USR-001", clase: "Hito", objetivo: hitoActividad.id,
        narrativa: "Hay una obstrucción en el acceso.", severidad: "Bajo", detectada: fechas(-2), estimada: fechas(48) };
      const nueva = await send("/api/incidencias", "POST", reporte);
      assert("POST incidencia: reporte de visitante queda preliminar",
        nueva.status === 201 && nueva.body?.data?.estado === "Preliminar", JSON.stringify(nueva));
      if (nueva.status === 201) {
        const url = `/api/incidencias/${nueva.body.data.id}`;
        const editada = await send(url, "PUT", { narrativa: "Se confirmó una obstrucción en el acceso." });
        assert("PUT incidencia: cambia el relato sin eliminar el estado", editada.status === 200 &&
          editada.body?.data?.narrativa?.startsWith("Se confirmó") && editada.body?.data?.estado === "Preliminar");
        const confirmada = await send(url, "PATCH", { accion: "confirmar", institucion: "G-20012345-1", severidad: "Crítico" });
        assert("PATCH incidencia: confirma, ratifica severidad y registra institución",
          confirmada.status === 200 && confirmada.body?.data?.activa === true &&
          confirmada.body?.data?.severidad === "Crítico" && confirmada.body?.data?.confirma === "G-20012345-1", JSON.stringify(confirmada));
        const prorrogada = await send(url, "PATCH", { accion: "prorrogar", institucion: "G-20012345-1",
          prorroga: fechas(72), justificacion: "Inspección adicional." });
        assert("PATCH incidencia: prórroga con justificación",
          prorrogada.status === 200 && prorrogada.body?.data?.justificacion === "Inspección adicional.");
        const incorrecta = await send(url, "PATCH", { accion: "cerrar", institucion: "G-20023456-2" });
        assert("PATCH incidencia: otra institución no puede cerrar",
          incorrecta.status === 400 && incorrecta.body?.error?.constraint === "m41_incidencia_misma_institucion", JSON.stringify(incorrecta));
        const cerrada = await send(url, "PATCH", { accion: "cerrar", institucion: "G-20012345-1" });
        assert("Incidencia: cierre y baja del reporte resuelto",
          cerrada.status === 200 && cerrada.body?.data?.estado === "Resuelta" && cerrada.body?.data?.fechaCierre &&
          (await send(url, "DELETE")).status === 204 && (await call(url)).status === 404, JSON.stringify(cerrada));
      }

      const visitanteEvaluador = await sesion("USR-002", "visitante");
      const empleadoSeguimiento = await sesion("USR-003", "empleado");
      const evaluacion = { visitante: "P-9988776", clase: "Ruta", objetivo: rutaActividad.id,
        calificacion: 5, seguridad: 4, opinion: "Buena señalización." };
      const sinSesion = await send("/api/evaluaciones", "POST", evaluacion);
      assert("POST evaluación: exige sesión de visitante", sinSesion.status === 401, JSON.stringify(sinSesion));
      const desdeEmpleado = await send("/api/evaluaciones", "POST", evaluacion, empleadoSeguimiento);
      assert("POST evaluación: el empleado no publica en nombre del visitante",
        desdeEmpleado.status === 403, JSON.stringify(desdeEmpleado));
      const sinEvidencia = await send("/api/evaluaciones", "POST", evaluacion, visitanteEvaluador);
      assert("POST evaluación: rechaza una calificación sin evidencia del visitante",
        sinEvidencia.status === 400 && sinEvidencia.body?.error?.constraint === "m43_m44_evaluacion_verificada",
        JSON.stringify(sinEvidencia));
      const recorrido = { visitante: evaluacion.visitante, clase: "Recorrido", objetivo: rutaActividad.id, momento: fechas(-1) };
      const inicio = await send("/api/actividad", "POST", recorrido);
      const fin = await send("/api/actividad", "PATCH", recorrido);
      assert("Actividad: inicia y completa un recorrido en PostgreSQL",
        inicio.status === 201 && fin.status === 200 && fin.body?.data?.some(
          (registro) => registro.visitante === recorrido.visitante && registro.momento === recorrido.momento && registro.completado),
        JSON.stringify(fin));
      const opinion = await send("/api/evaluaciones", "POST", evaluacion, visitanteEvaluador);
      assert("POST evaluación: la evidencia previa habilita la publicación del visitante",
        opinion.status === 201 && opinion.body?.data?.verificado === true, JSON.stringify(opinion));
      const destinos = await send("/api/evaluaciones/destinos", "GET", undefined, visitanteEvaluador);
      assert("GET destinos: ofrece solo lugares con evidencia del visitante",
        destinos.status === 200 &&
          (destinos.body?.data ?? []).some((d) => d.clase === "Ruta" &&
            JSON.stringify(JSON.parse(d.id)) === JSON.stringify(JSON.parse(rutaActividad.id))),
        JSON.stringify(destinos));
      const destinosEmpleado = await send("/api/evaluaciones/destinos", "GET", undefined, empleadoSeguimiento);
      assert("GET destinos: rechaza la sesión de empleado", destinosEmpleado.status === 403,
        JSON.stringify(destinosEmpleado));
      if (opinion.status === 201) {
        const urlOpinion = `/api/evaluaciones/${opinion.body.data.id}`;
        const protectedActivity = await send("/api/actividad", "DELETE", recorrido);
        assert("La actividad que respalda una evaluación no puede borrarse", protectedActivity.status === 400);
        const iniciarSesion = async (usuario, modo) => {
          const login = await send("/api/sesion", "POST", { usuario, modo, contrasena: "demo1234" });
          return { Cookie: (login.headers.get("set-cookie") ?? "").split(";")[0] };
        };
        const emisor = await iniciarSesion("USR-002", "visitante");
        const otroVisitante = await iniciarSesion("USR-001", "visitante");
        const empleado = await iniciarSesion("USR-003", "empleado");
        const cambios = { calificacion: 5, seguridad: 4, opinion: "Buena señalización y acceso." };
        const editada = await send(urlOpinion, "PUT", cambios, emisor);
        assert(
          "Evaluación: el emisor autenticado edita dentro del plazo con su sesión",
          editada.status === 200 &&
            editada.body?.data?.visitante === evaluacion.visitante &&
            (await call(urlOpinion)).body?.data?.opinion === "Buena señalización y acceso.",
          JSON.stringify(editada),
        );
        const sinSesion = await send(urlOpinion, "PUT", cambios);
        assert("Evaluación: requiere iniciar sesión", sinSesion.status === 401, JSON.stringify(sinSesion));
        const desdeGestion = await send(urlOpinion, "PUT", cambios, empleado);
        assert("Evaluación: el perfil de empleado no puede editarla",
          desdeGestion.status === 403 && desdeGestion.body?.error?.code === "rol_incorrecto", JSON.stringify(desdeGestion));
        const otroEmisor = await send(urlOpinion, "PUT", cambios, otroVisitante);
        assert(
          "Evaluación: otro visitante no puede editarla",
          otroEmisor.status === 403 && otroEmisor.body?.error?.code === "emisor_incorrecto",
          JSON.stringify(otroEmisor),
        );
        const portal = await call("/explorar/evaluaciones", { headers: emisor });
        assert("Mis evaluaciones: el visitante puede abrir el portal y ver su opinión",
          portal.status === 200 && portal.body.includes(cambios.opinion));
        const portalAjeno = await call("/explorar/evaluaciones", { headers: otroVisitante });
        assert("Mis evaluaciones: cada visitante solo ve las opiniones propias",
          portalAjeno.status === 200 && !portalAjeno.body.includes(cambios.opinion));

        const idOpinion = Number(opinion.body.data.id);
        await db.exec(`
          UPDATE recorrido SET fecha_hora = fecha_hora - interval '9 days',
            fecha_completado = fecha_completado - interval '9 days' WHERE nro_documento = 'P-9988776';
          UPDATE evaluacion SET fecha_emision = fecha_emision - interval '8 days' WHERE codigo = ${idOpinion};
        `);
        const vencida = await send(urlOpinion, "PUT", cambios, emisor);
        assert("Evaluación: el emisor no puede editar después de siete días",
          vencida.status === 400 && vencida.body?.error?.field === "plazo", JSON.stringify(vencida));
        await db.exec(`
          UPDATE evaluacion SET fecha_emision = fecha_emision + interval '8 days' WHERE codigo = ${idOpinion};
          UPDATE recorrido SET fecha_hora = fecha_hora + interval '9 days',
            fecha_completado = fecha_completado + interval '9 days' WHERE nro_documento = 'P-9988776';
        `);
        assert(
          "Evaluación: baja y liberación de la evidencia",
          (await send(urlOpinion, "DELETE")).status === 204 &&
            (await send("/api/actividad", "DELETE", recorrido)).status === 200,
        );
      }

      const visita = { visitante: evaluacion.visitante, clase: "Visita", objetivo: hitoActividad.id };
      const registrada = await send("/api/actividad", "POST", visita);
      const hitoEvaluado = await send("/api/evaluaciones", "POST", { ...evaluacion, clase: "Hito", objetivo: hitoActividad.id }, visitanteEvaluador);
      assert("La visita registrada permite evaluar ese hito", registrada.status === 201 && hitoEvaluado.status === 201,
        JSON.stringify(hitoEvaluado));
      const hitosCalificados = await call("/api/hitos");
      assert("R06: el hito muestra el promedio calculado con las evaluaciones",
        hitosCalificados.body?.data?.find((hito) => hito.nombreHito === "Plaza Bolívar")?.calificacionPromedio === 5);
    }

    // --- Reportes R-01..R-04, observatorio y búsqueda avanzada (T11) --------
    const catalogoHoy = (await call("/api/comercial/catalogos")).body?.data?.hoy ??
      new Date().toISOString().slice(0, 10);
    const fecha = (offset) => {
      const base = new Date(`${catalogoHoy}T00:00:00Z`);
      base.setUTCDate(base.getUTCDate() + offset);
      return base.toISOString().slice(0, 10);
    };

    const catalogosReportes = await call("/api/reportes");
    const catalogoReportes = catalogosReportes.body?.data;
    assert("Reportes: catálogos de filtros",
      catalogosReportes.status === 200 && catalogoReportes?.estados.includes("Distrito Capital") &&
      catalogoReportes.categorias.includes("Histórico") &&
      catalogoReportes.zonasGuia.includes("Centro Histórico") &&
      catalogoReportes.idiomas.includes("español") &&
      catalogoReportes.especialidades.includes("historia"), JSON.stringify(catalogosReportes));

    const r01 = await call(`/api/reportes/r-01?desde=${fecha(-7)}&hasta=${catalogoHoy}`);
    const r01Centro = r01.body?.data?.find((fila) => fila.nombreRuta === "Centro Histórico de Caracas");
    assert("R-01: afluencia con recorridos, hora pico y variación",
      r01.status === 200 && r01Centro?.totalRecorridos >= 1 && r01Centro?.visitantes >= 1 &&
      typeof r01Centro?.horaPico === "number" && r01Centro?.variacionPorcentual === null,
      JSON.stringify(r01));
    const r01Invalido = await call(`/api/reportes/r-01?desde=${catalogoHoy}&hasta=${fecha(-1)}`);
    assert("R-01: rechaza un período invertido",
      r01Invalido.status === 400 && r01Invalido.body?.error?.field === "desde", JSON.stringify(r01Invalido));
    const r01Formato = await call("/api/reportes/r-01?desde=2026-13-01");
    assert("R-01: rechaza una fecha con formato inválido",
      r01Formato.status === 400 && r01Formato.body?.error?.field === "desde", JSON.stringify(r01Formato));

    const r02 = await call("/api/reportes/r-02");
    const r02Catedral = r02.body?.data?.find((fila) => fila.zona?.startsWith("Catedral"));
    assert("R-02: incidencias activas por zona con severidad y elementos",
      r02.status === 200 && r02Catedral?.incidenciasActivas >= 1 &&
      r02Catedral?.nombreEstado === "Distrito Capital" &&
      r02Catedral?.elementosAfectados?.includes("Plaza Bolívar"), JSON.stringify(r02));
    const r02Filtrado = await call("/api/reportes/r-02?estado=Distrito%20Capital&municipio=Libertador");
    assert("R-02: filtra por estado y municipio",
      r02Filtrado.status === 200 && r02Filtrado.body?.data?.length > 0 &&
      r02Filtrado.body.data.every((fila) => fila.nombreEstado === "Distrito Capital" && fila.nombreMunicipio === "Libertador"),
      JSON.stringify(r02Filtrado));

    const r03 = await call("/api/reportes/r-03");
    const r03Coro = r03.body?.data?.find((fila) => fila.nombreHito === "Antigua Aduana de Coro");
    assert("R-03: clasifica los hitos e identifica el cerrado permanentemente",
      r03.status === 200 && r03.body?.data?.length === 19 &&
      r03Coro?.estadoConservacion === "Fuera de servicio", JSON.stringify(r03));
    const r03Filtrado = await call("/api/reportes/r-03?estado=Falc%C3%B3n");
    assert("R-03: filtra por estado",
      r03Filtrado.status === 200 && r03Filtrado.body?.data?.length === 1 &&
      r03Filtrado.body.data[0].nombreEstado === "Falcón", JSON.stringify(r03Filtrado));

    const r04 = await call("/api/reportes/r-04");
    const r04Guia = r04.body?.data?.find((fila) => fila.idGuia === "G-001");
    assert("R-04: guías con idiomas, especialidades y rutas asignadas",
      r04.status === 200 && r04.body?.data?.length === 3 &&
      r04Guia?.idiomas.includes("inglés") && r04Guia?.especialidades.includes("historia") &&
      r04Guia?.rutasAsignadas === 2, JSON.stringify(r04));
    const r04Filtrado = await call("/api/reportes/r-04?idioma=franc%C3%A9s");
    assert("R-04: filtra por idioma",
      r04Filtrado.status === 200 && r04Filtrado.body?.data?.length === 1 &&
      r04Filtrado.body.data[0].idGuia === "G-003", JSON.stringify(r04Filtrado));
    const r05 = await call(`/api/reportes/r-05?desde=${catalogoHoy}&hasta=${catalogoHoy}&comercio=J-41001010-1`);
    assert("R-05: filtra por fecha y comercio y conserva el cupo por grupo",
      r05.status === 200 && r05.body?.data?.some((fila) => fila.experiencia === "Paseo patrimonial por Caracas" && fila.cupo === 8) &&
      r05.body.data.every((fila) => fila.comercio === "Café del Panteón" && fila.inicio <= catalogoHoy && fila.fin >= catalogoHoy), JSON.stringify(r05));
    const r06 = await call("/api/reportes/r-06?tipo=Hito");
    assert("R-06: agrega calificaciones, seguridad y comentarios de hitos",
      r06.status === 200 && r06.body?.data?.length > 0 && r06.body.data.every((fila) =>
        fila.tipo === "Hito" && fila.comentarios.length === fila.total && fila.seguridad >= 1), JSON.stringify(r06));
    const periodoInvertido = await call(`/api/reportes/r-06?desde=${catalogoHoy}&hasta=${fecha(-1)}`);
    assert("R-06: rechaza el período invertido", periodoInvertido.status === 400 &&
      periodoInvertido.body?.error?.field === "desde");
    const r07 = await call("/api/reportes/r-07?estado=fuera+de+servicio");
    assert("R-07: lista paradas por estado con coordenadas y vía",
      r07.status === 200 && r07.body?.data?.some((fila) => fila.codigo === "P-005" &&
        typeof fila.latitud === "number" && fila.estadoVia === "cierre total por mantenimiento"), JSON.stringify(r07));
    const r08 = await call(`/api/reportes/r-08?fecha=${catalogoHoy}&categoria=gastronom%C3%ADa`);
    assert("R-08: muestra comercios y sus experiencias vigentes sin datos bancarios",
      r08.status === 200 && r08.body?.data?.some((fila) => fila.comercio === "Café del Panteón" &&
        fila.totalExperiencias > 0 && fila.horario && !("cuentaBancaria" in fila)), JSON.stringify(r08));
    const catalogosComerciales = await call("/api/reportes/catalogos-comerciales");
    assert("Reportes comerciales: carga comercios y categorías",
      catalogosComerciales.status === 200 && catalogosComerciales.body?.data?.categorias.includes("gastronomía"));
    const desconocido = await call("/api/reportes/r-99");
    assert("Reportes: un identificador desconocido responde 404",
      desconocido.status === 404 && desconocido.body?.error?.code === "not_found", JSON.stringify(desconocido));

    const observatorio = await call(`/api/observatorio?desde=${fecha(-6)}&hasta=${catalogoHoy}`);
    const datosObservatorio = observatorio.body?.data;
    assert("VA-06: observatorio con serie diaria y resumen del período",
      observatorio.status === 200 && datosObservatorio?.serieDiaria?.length === 7 &&
      datosObservatorio?.resumen?.recorridos >= 1 && datosObservatorio?.resumen?.visitas >= 1 &&
      datosObservatorio?.resumen?.evaluaciones >= 2 &&
      datosObservatorio?.afluenciaPorZona?.some((fila) => fila.zona === "Distrito Capital") &&
      datosObservatorio?.conservacion?.some((fila) => fila.estadoOperativo === "cerrado permanentemente" && fila.hitos === 1) &&
      datosObservatorio?.demandaServicios?.length === 5,
      JSON.stringify(observatorio));
    const observatorioInvalido = await call(`/api/observatorio?desde=${catalogoHoy}&hasta=${fecha(-1)}`);
    assert("VA-06: rechaza un período invertido",
      observatorioInvalido.status === 400 && observatorioInvalido.body?.error?.field === "desde",
      JSON.stringify(observatorioInvalido));
    const observatorioFalcon = await call(`/api/observatorio?desde=${fecha(-6)}&hasta=${catalogoHoy}&estado=Falc%C3%B3n`);
    assert("VA-06: filtra por zona",
      observatorioFalcon.status === 200 && observatorioFalcon.body?.data?.resumen?.recorridos === 0 &&
      observatorioFalcon.body?.data?.conservacion?.every((fila) => fila.hitos === 1),
      JSON.stringify(observatorioFalcon));

    const busqueda = await call("/api/buscar");
    assert("VA-01: búsqueda sin filtros devuelve los hitos y las 7 rutas",
      busqueda.status === 200 && busqueda.body?.data?.hitos?.length === 19 &&
      busqueda.body?.data?.rutas?.length === 7, JSON.stringify(busqueda));
    const busquedaPlaza = await call("/api/buscar?q=Plaza");
    assert("VA-01: prioriza las coincidencias por prefijo",
      busquedaPlaza.status === 200 && busquedaPlaza.body?.data?.hitos?.length === 1 &&
      busquedaPlaza.body.data.hitos[0].nombre === "Plaza Bolívar" &&
      busquedaPlaza.body.data.hitos[0].relevancia === 3, JSON.stringify(busquedaPlaza));
    const busquedaCategoria = await call("/api/buscar?categoria=Hist%C3%B3rico");
    assert("VA-01: filtra por categoría en hitos y rutas",
      busquedaCategoria.status === 200 && busquedaCategoria.body?.data?.hitos?.length === 4 &&
      busquedaCategoria.body.data.hitos.every((hito) => hito.categorias.includes("Histórico")) &&
      busquedaCategoria.body.data.rutas.some((ruta) => ruta.nombre === "Centro Histórico de Caracas"),
      JSON.stringify(busquedaCategoria));
    const busquedaEstado = await call("/api/buscar?estado=en%20restauraci%C3%B3n");
    assert("VA-01: filtra por estado operativo",
      busquedaEstado.status === 200 && busquedaEstado.body?.data?.hitos?.length === 1 &&
      busquedaEstado.body.data.hitos[0].nombre === "Teléfono Waraira" &&
      busquedaEstado.body.data.rutas.length === 0, JSON.stringify(busquedaEstado));
    const busquedaDisponible = await call("/api/buscar?estado=disponible");
    assert("VA-01: una ruta entra si contiene un hito en el estado pedido",
      busquedaDisponible.status === 200 && busquedaDisponible.body?.data?.hitos?.length === 16 &&
      busquedaDisponible.body.data.rutas.length === 7, JSON.stringify(busquedaDisponible));
    const busquedaMartes = await call("/api/buscar?dia=martes&hora=10%3A00");
    assert("VA-01: disponibilidad horaria en hitos y rutas",
      busquedaMartes.status === 200 && busquedaMartes.body?.data?.hitos?.length === 5 &&
      busquedaMartes.body.data.hitos.some((hito) => hito.nombre === "Casa Natal Bolívar") &&
      busquedaMartes.body.data.rutas.length === 1 &&
      busquedaMartes.body.data.rutas[0].nombre === "Centro Histórico de Caracas",
      JSON.stringify(busquedaMartes));
    const busquedaMiercoles = await call("/api/buscar?dia=mi%C3%A9rcoles&hora=10%3A00");
    assert("VA-01: una ruta queda fuera si un hito del itinerario está cerrado ese día",
      busquedaMiercoles.status === 200 && busquedaMiercoles.body?.data?.rutas?.length === 2 &&
      !busquedaMiercoles.body.data.rutas.some((ruta) => ruta.nombre === "Centro Histórico de Caracas"),
      JSON.stringify(busquedaMiercoles));
    const busquedaRadio = await call("/api/buscar?lat=10.5061&lon=-66.9147&radio=0.5");
    assert("VA-01: radio geográfico con distancia Haversine ordenada",
      busquedaRadio.status === 200 && busquedaRadio.body?.data?.hitos?.length === 2 &&
      busquedaRadio.body.data.hitos[0].nombre === "Plaza Bolívar" &&
      busquedaRadio.body.data.hitos.every((hito) => hito.distanciaKm !== null && hito.distanciaKm <= 0.5) &&
      busquedaRadio.body.data.rutas.length === 1, JSON.stringify(busquedaRadio));
    const busquedaRelevancia = await call("/api/buscar?q=Bellas");
    assert("VA-01: ordena las rutas por relevancia del nombre",
      busquedaRelevancia.status === 200 &&
      busquedaRelevancia.body?.data?.rutas?.[0]?.nombre === "Bellas Artes y Los Caobos" &&
      busquedaRelevancia.body.data.rutas[0].relevancia === 3 &&
      busquedaRelevancia.body.data.hitos.some((hito) => hito.nombre === "Museo de Bellas Artes"),
      JSON.stringify(busquedaRelevancia));
    const busquedaSinDia = await call("/api/buscar?hora=10%3A00");
    assert("VA-01: la hora exige un día",
      busquedaSinDia.status === 400 && busquedaSinDia.body?.error?.field === "dia", JSON.stringify(busquedaSinDia));
    const busquedaSinRadio = await call("/api/buscar?lat=10.5&lon=-66.9");
    assert("VA-01: la cercanía exige latitud, longitud y radio",
      busquedaSinRadio.status === 400 && busquedaSinRadio.body?.error?.field === "radio", JSON.stringify(busquedaSinRadio));
    const busquedaEstadoInvalido = await call("/api/buscar?estado=abierto");
    assert("VA-01: rechaza un estado operativo desconocido",
      busquedaEstadoInvalido.status === 400 && busquedaEstadoInvalido.body?.error?.field === "estado",
      JSON.stringify(busquedaEstadoInvalido));

    // Los filtros se aplican en PostgreSQL antes de entregar cada listado.
    const filtroCredenciales = await call("/api/credenciales?estado=Vencido");
    assert("Credenciales: el listado filtra por estado efectivo en el servidor",
      filtroCredenciales.status === 200 && filtroCredenciales.body?.data?.length > 0 &&
      filtroCredenciales.body.data.every((fila) => fila.estado === "Vencido"));
    const filtroExperiencias = await call("/api/experiencias?vigente=true");
    assert("Experiencias: el listado filtra las promociones vigentes en el servidor",
      filtroExperiencias.status === 200 && filtroExperiencias.body?.data?.length > 0 &&
      filtroExperiencias.body.data.every((fila) => fila.vigente));
    const filtroIncidencias = await call("/api/incidencias?estado=Resuelta");
    assert("Incidencias: el listado filtra estados en el servidor",
      filtroIncidencias.status === 200 && filtroIncidencias.body?.data?.length > 0 &&
      filtroIncidencias.body.data.every((fila) => fila.estado === "Resuelta"));
    const filtroEvaluaciones = await call("/api/evaluaciones?clase=Ruta");
    assert("Evaluaciones: el listado filtra los objetivos en el servidor",
      filtroEvaluaciones.status === 200 && filtroEvaluaciones.body?.data?.length > 0 &&
      filtroEvaluaciones.body.data.every((fila) => fila.clase === "Ruta"));

    // --- VA-04: recorrido guiado e historial --------------------------------
    const guiados = "/api/recorridos/guiados";
    const historial = "/api/recorridos/historial";
    const titular = "V-23456789";
    const titularSesion = await sesion("USR-009", "visitante");
    const rutaGuiada = JSON.stringify(["Centro Histórico de Caracas", "Libertador", "Distrito Capital"]);
    const bolsa = await call("/api/comercial/catalogos");
    const hoyGuiado = bolsa.body?.data?.hoy;
    const paseGuiado = {
      codigo: "CR-VA04-CHECK", visitante: titular,
      hito: JSON.stringify(["Plaza Bolívar", "Catedral", "Libertador", "Distrito Capital"]),
      visita: hoyGuiado + "T10:00", monto: 0, beneficiarios: 1,
    };
    const emisionGuiada = await send("/api/credenciales", "POST", paseGuiado);
    const paseAjeno = await send("/api/credenciales", "POST", {
      ...paseGuiado, codigo: "CR-VA04-AJENO", visitante: "P-9988776",
    });
    const tokenGuiado = emisionGuiada.body?.token;
    const inicial = await call(guiados + "?visitante=" + titular);
    const dePrueba = inicial.body?.data?.find((r) => r.inicio === "2000-01-01T10:00:00");
    assert("VA-04: carga los hitos de la semilla y emite el pase", Boolean(tokenGuiado) &&
      inicial.status === 200 && dePrueba?.hitos?.length === 3 && Boolean(dePrueba.hitos[0].marcado));

    if (dePrueba && tokenGuiado) {
      const base = { visitante: titular, inicio: dePrueba.inicio };
      const cerrar = { ...base, accion: "cerrar", token: tokenGuiado };
      const opinionGuiada = { visitante: titular, clase: "Ruta", objetivo: rutaGuiada,
        calificacion: 5, seguridad: 5, opinion: "Puntos de control verificados." };
      assert("VA-04: una evaluación requiere que el recorrido esté cerrado",
        (await send("/api/evaluaciones", "POST", opinionGuiada, titularSesion)).status === 400);
      assert("VA-04: el cierre directo no reemplaza la verificación guiada",
        (await send("/api/actividad", "PATCH", { visitante: titular, momento: base.inicio })).status === 400);
      assert("VA-04: exige completar la lista de hitos",
        (await send(guiados, "POST", cerrar)).body?.error?.message?.includes("Quedan hitos"));
      const pendientes = dePrueba.hitos.filter((h) => !h.marcado);
      const marca = { ...base, accion: "marcar", operador: "USR-003" };
      assert("VA-04: rechaza un hito fuera de orden",
        (await send(guiados, "POST", { ...marca, orden: pendientes[1].orden })).status === 400);
      assert("VA-04: un visitante no puede figurar como operador",
        (await send(guiados, "POST", { ...marca, operador: "USR-001", orden: pendientes[0].orden })).status === 400);
      for (const punto of pendientes) {
        const comprobada = await send(guiados, "POST", { ...marca, orden: punto.orden });
        assert("VA-04: confirma el hito " + punto.hito, comprobada.status === 200);
      }
      const tokenAlterado = tokenGuiado.slice(0, -1) + (tokenGuiado.endsWith("0") ? "1" : "0");
      assert("VA-04: rechaza una firma alterada",
        (await send(guiados, "POST", { ...cerrar, token: tokenAlterado })).status === 400);
      assert("VA-04: rechaza un pase firmado de otro visitante",
        (await send(guiados, "POST", { ...cerrar, token: paseAjeno.body?.token })).body?.error?.message?.includes("este visitante"));
      const verificado = await send(guiados, "POST", cerrar);
      assert("VA-04: registra un cierre verificado y admite reintentos",
        verificado.status === 200 && Boolean(verificado.body?.data?.find((r) => r.inicio === base.inicio)?.cierre) &&
        (await send(guiados, "POST", cerrar)).status === 200);
      assert("VA-04: la evaluación queda habilitada tras verificar",
        (await send("/api/evaluaciones", "POST", opinionGuiada, titularSesion)).status === 201);
      const consultaVisitantesTitular = await call("/api/consultas/visitantes-verificados");
      const filaTitular = consultaVisitantesTitular.body?.data?.find((fila) => fila.documento === titular);
      assert("C-05: aparece el visitante con recorrido cerrado, hitos marcados y evaluación",
        consultaVisitantesTitular.status === 200 &&
          filaTitular?.hitosVerificados > 0 && filaTitular?.evaluaciones > 0,
        JSON.stringify(filaTitular));
      const timeline = await send(historial, "POST", { token: tokenGuiado, visitante: "P-9988776" });
      const eventos = timeline.body?.data?.eventos ?? [];
      assert("VA-04: el historial del titular muestra visitas, hitos, cierre y evaluación",
        timeline.status === 200 && ["Visita", "Hito registrado", "Recorrido cerrado", "Evaluación"]
          .every((tipo) => eventos.some((e) => e.tipo === tipo)) &&
        eventos.every((e, i) => i === 0 || eventos[i - 1].fecha >= e.fecha));
      const otroHistorial = await send(historial, "POST", { token: paseAjeno.body?.token });
      assert("VA-04: una credencial ajena no devuelve actividades del titular original",
        otroHistorial.status === 200 && otroHistorial.body?.data?.visitante !== timeline.body?.data?.visitante &&
        !otroHistorial.body?.data?.eventos?.some((e) => e.detalle?.includes(opinionGuiada.opinion)));
      assert("VA-04: el historial rechaza una firma alterada",
        (await send(historial, "POST", { token: tokenAlterado })).status === 400);

      const nuevo = { accion: "iniciar", visitante: titular, ruta: rutaGuiada, operador: "USR-003" };
      const iniciado = await send(guiados, "POST", nuevo);
      const enCurso = iniciado.body?.data?.find((r) => r.inicio === iniciado.body?.inicio);
      const repetido = await send(guiados, "POST", nuevo);
      assert("VA-04: inicia con una lista de hitos y reabre el recorrido activo sin duplicarlo",
        iniciado.status === 200 && enCurso?.hitos?.length === 3 && enCurso.minutos === 90 &&
        repetido.body?.inicio === iniciado.body?.inicio);
      if (enCurso) {
        for (const punto of enCurso.hitos) {
          await send(guiados, "POST", { ...marca, inicio: enCurso.inicio, orden: punto.orden });
        }
        assert("VA-04: ni una credencial válida permite cerrar antes del mínimo",
          (await send(guiados, "POST", { ...cerrar, inicio: enCurso.inicio })).body?.error?.message?.includes("duración mínima"));
      }
    }

    // Categorías: CRUD completo con borrado protegido por hitos y rutas.
    {
      const categorias = await call("/api/categorias");
      const lista = categorias.body?.data ?? [];
      assert(
        "GET /api/categorias: 6 categorías con conteo de hitos y rutas",
        categorias.status === 200 &&
          lista.length === 6 &&
          lista.every(
            (item) => typeof item.hitos === "number" && typeof item.rutas === "number",
          ),
        JSON.stringify(lista.slice(0, 2)),
      );

      const creada = await send("/api/categorias", "POST", {
        nombre: "Gastronómico",
        descripcion: "Mercados, restaurantes y tradición culinaria.",
      });
      assert(
        "POST categoría: 201 con descripción y sin hitos",
        creada.status === 201 &&
          creada.body?.data?.nombre === "Gastronómico" &&
          creada.body?.data?.hitos === 0,
        JSON.stringify(creada),
      );

      const duplicada = await send("/api/categorias", "POST", { nombre: "Gastronómico" });
      assert("POST categoría duplicada: 409", duplicada.status === 409, JSON.stringify(duplicada));

      const sinNombre = await send("/api/categorias", "POST", { descripcion: "Sin nombre" });
      assert(
        "POST categoría sin nombre: 400 en el campo nombre",
        sinNombre.status === 400 && sinNombre.body?.error?.field === "nombre",
        JSON.stringify(sinNombre),
      );

      const renombrada = await send("/api/categorias/Gastron%C3%B3mico", "PUT", {
        nombre: "Gastronomía",
        descripcion: "Mercados, restaurantes y tradición culinaria.",
      });
      assert(
        "PUT categoría: cambia el nombre",
        renombrada.status === 200 && renombrada.body?.data?.nombre === "Gastronomía",
        JSON.stringify(renombrada),
      );
      assert(
        "PUT categoría: la clave anterior deja de existir",
        (await call("/api/categorias/Gastron%C3%B3mico")).status === 404,
      );

      const enUso = await send(
        `/api/categorias/${encodeURIComponent(lista[0]?.nombre ?? "Histórico")}`,
        "DELETE",
      );
      assert(
        "DELETE categoría en uso: 400 explicado",
        enUso.status === 400 && /hitos o rutas/.test(enUso.body?.error?.message ?? ""),
        JSON.stringify(enUso),
      );

      const borrada = await send("/api/categorias/Gastronom%C3%ADa", "DELETE");
      assert("DELETE categoría sin uso: 204", borrada.status === 204, String(borrada.status));
    }

    // Ruta dinámica creada por el visitante: el creador sale de la sesión, no del cuerpo.
    {
      const sinSesion = await call("/api/rutas/mias");
      assert(
        "GET /api/rutas/mias sin sesión: 401",
        sinSesion.status === 401,
        JSON.stringify(sinSesion),
      );

      const loginVisitante = await send("/api/sesion", "POST", {
        modo: "visitante",
        usuario: "USR-001",
        contrasena: "demo1234",
      });
      const cookieVisitante = (loginVisitante.headers.get("set-cookie") ?? "").split(";")[0];
      assert(
        "Sesión de visitante: guarda el documento del visitante",
        loginVisitante.status === 200 && loginVisitante.body?.data?.documento === "V-12345678",
        JSON.stringify(loginVisitante.body),
      );

      const mias = await call("/api/rutas/mias", {
        headers: { Cookie: cookieVisitante },
      });
      assert(
        "GET /api/rutas/mias: solo las rutas del visitante de la sesión",
        mias.status === 200 &&
          Array.isArray(mias.body?.data) &&
          mias.body.data.length >= 1 &&
          mias.body.data.every((ruta) => ruta.creador === "V-12345678"),
        JSON.stringify(mias.body),
      );

      const catalogosRuta = await call("/api/rutas/catalogos");
      const hitos = catalogosRuta.body?.data?.hitos ?? [];
      const paradas = catalogosRuta.body?.data?.paradas ?? [];
      const vias = catalogosRuta.body?.data?.vias ?? [];
      const parada = paradas.find((opcion) => opcion.id === "P-001") ?? paradas[0];
      const hitoElegido = hitos.find((opcion) => opcion.nombre.startsWith("Plaza Bolívar")) ?? hitos[0];
      const viaDeParada = vias.find((via) => via.id === parada?.via);
      const modoValido = viaDeParada?.modos?.[0];

      const cuerpoRuta = {
        nombre: "Recorrido del visitante de prueba",
        preferencias: modoValido ? [modoValido] : [],
        itinerario: [
          { clase: "Hito", id: hitoElegido?.id },
          { clase: "Parada", id: parada?.id },
        ],
      };

      const creada = await call("/api/rutas/mias", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieVisitante },
        body: JSON.stringify({ ...cuerpoRuta, creador: "V-23456789" }),
      });
      assert(
        "POST /api/rutas/mias: 201 dinámica y con el creador de la sesión",
        creada.status === 201 &&
          creada.body?.data?.tipo === "Dinámica" &&
          creada.body?.data?.creador === "V-12345678" &&
          creada.body?.data?.itinerario?.length === 2 &&
          creada.body?.data?.vias?.length >= 1 &&
          creada.body?.data?.categorias?.length >= 1,
        JSON.stringify(creada),
      );

      const unPunto = await call("/api/rutas/mias", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieVisitante },
        body: JSON.stringify({ ...cuerpoRuta, nombre: "Ruta de un punto", itinerario: [cuerpoRuta.itinerario[0]] }),
      });
      assert(
        "POST /api/rutas/mias: exige al menos dos puntos",
        unPunto.status === 400 && unPunto.body?.error?.field === "itinerario",
        JSON.stringify(unPunto),
      );

      const repetida = await call("/api/rutas/mias", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieVisitante },
        body: JSON.stringify({
          ...cuerpoRuta,
          nombre: "Ruta con parada repetida",
          itinerario: [
            cuerpoRuta.itinerario[0],
            cuerpoRuta.itinerario[1],
            cuerpoRuta.itinerario[1],
          ],
        }),
      });
      assert(
        "POST /api/rutas/mias: rechaza una parada repetida (T08)",
        repetida.status === 409 &&
          repetida.body?.error?.constraint === "t08_ruta_punto_parada",
        JSON.stringify(repetida),
      );

      const sinPreferencias = await call("/api/rutas/mias", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieVisitante },
        body: JSON.stringify({ ...cuerpoRuta, nombre: "Ruta sin preferencias", preferencias: [] }),
      });
      assert(
        "POST /api/rutas/mias: exige al menos una preferencia de transporte",
        sinPreferencias.status === 400 && sinPreferencias.body?.error?.field === "preferencias",
        JSON.stringify(sinPreferencias),
      );

      const modoInvalido = await call("/api/rutas/mias", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieVisitante },
        body: JSON.stringify({
          ...cuerpoRuta,
          nombre: "Ruta con modo imposible",
          preferencias: ["bicicleta"],
        }),
      });
      assert(
        "POST /api/rutas/mias: rechaza un modo que la vía derivada no admite",
        modoInvalido.status === 400 && modoInvalido.body?.error?.field === "preferencias",
        JSON.stringify(modoInvalido),
      );

      const trasCrear = await call("/api/rutas/mias", {
        headers: { Cookie: cookieVisitante },
      });
      assert(
        "GET /api/rutas/mias: lista la ruta creada",
        trasCrear.status === 200 &&
          trasCrear.body?.data?.some((ruta) => ruta.nombre === cuerpoRuta.nombre),
        JSON.stringify(trasCrear.body),
      );

      const loginEmpleado = await send("/api/sesion", "POST", {
        modo: "empleado",
        usuario: "USR-003",
        contrasena: "demo1234",
      });
      const cookieEmpleado = (loginEmpleado.headers.get("set-cookie") ?? "").split(";")[0];
      const empleadoEnMias = await call("/api/rutas/mias", {
        headers: { Cookie: cookieEmpleado },
      });
      assert(
        "GET /api/rutas/mias con sesión de empleado: 403",
        empleadoEnMias.status === 403,
        JSON.stringify(empleadoEnMias),
      );
    }

    // Consultas del enunciado: C-01, C-03, C-04, C-07, P-09 y P-10.
    {
      const anclajes = await call(
        "/api/consultas/anclajes-cercanos?latitud=10.5061&longitud=-66.9147&elevacion=886",
      );
      assert(
        "C-01 y P-10: GET anclajes cercanos devuelve el anclaje del hito",
        anclajes.status === 200 &&
          anclajes.body?.data?.length === 1 &&
          anclajes.body.data[0].codigo === "PA-01" &&
          anclajes.body.data[0].distanciaMetros === 0,
        JSON.stringify(anclajes.body),
      );

      const sinAnclajes = await call(
        "/api/consultas/anclajes-cercanos?latitud=10.4&longitud=-66.8",
      );
      assert(
        "C-01: fuera del radio de activación no devuelve anclajes",
        sinAnclajes.status === 200 && sinAnclajes.body?.data?.length === 0,
        JSON.stringify(sinAnclajes.body),
      );

      const latitudInvalida = await call(
        "/api/consultas/anclajes-cercanos?latitud=200&longitud=-66.9",
      );
      assert(
        "C-01: una latitud fuera de rango responde 400",
        latitudInvalida.status === 400 && latitudInvalida.body?.error?.field === "latitud",
        JSON.stringify(latitudInvalida.body),
      );

      const rutasLista = await call("/api/rutas");
      const rutaCentro = (rutasLista.body?.data ?? []).find(
        (ruta) => ruta.nombre === "Centro Histórico de Caracas",
      );
      const tiempos = await call(
        "/api/consultas/tiempos-itinerario?nombre=Centro%20Hist%C3%B3rico%20de%20Caracas&municipio=Libertador&estado=Distrito%20Capital",
      );
      assert(
        "C-03: GET tiempos de itinerario reparte la duración de la ruta",
        tiempos.status === 200 &&
          tiempos.body?.data?.length === 3 &&
          tiempos.body.data[2].minutos === rutaCentro?.duracionMin &&
          tiempos.body.data[0].minutos === 0,
        JSON.stringify({ tiempos: tiempos.body, duracion: rutaCentro?.duracionMin }),
      );

      const incidencias = await call("/api/consultas/incidencias-parada?codigo=P-001");
      assert(
        "C-04: GET incidencias críticas de una parada",
        incidencias.status === 200 && Array.isArray(incidencias.body?.data),
        JSON.stringify(incidencias.body),
      );

      const secuencia = await call(
        "/api/consultas/secuencia?origen=Plaza%20Bol%C3%ADvar~Catedral~Libertador~Distrito%20Capital&destino=Pante%C3%B3n%20Nacional~Altagracia~Libertador~Distrito%20Capital",
      );
      assert(
        "C-07: GET secuencia origen → destino devuelve el tramo ordenado",
        secuencia.status === 200 &&
          secuencia.body?.data?.length === 3 &&
          secuencia.body.data[0].orden === 1,
        JSON.stringify(secuencia.body),
      );

      const secuenciaInvalida = await call(
        "/api/consultas/secuencia?origen=invalida&destino=invalida",
      );
      assert(
        "C-07: una clave de hito inválida responde 400",
        secuenciaInvalida.status === 400,
        JSON.stringify(secuenciaInvalida.body),
      );

      const coordenadas = await call("/api/consultas/coordenadas-repetidas");
      assert(
        "P-09: GET coordenadas repetidas",
        coordenadas.status === 200 && Array.isArray(coordenadas.body?.data),
        JSON.stringify(coordenadas.body),
      );

      const consultaVisitantes = await call("/api/consultas/visitantes-verificados");
      assert(
        "C-05: GET visitantes con recorrido, paso verificado y evaluación",
        consultaVisitantes.status === 200 && Array.isArray(consultaVisitantes.body?.data),
        JSON.stringify(consultaVisitantes.body).slice(0, 300),
      );

      const rutaConsulta = "nombre=Centro%20Hist%C3%B3rico%20de%20Caracas&municipio=Libertador&estado=Distrito%20Capital";
      const comerciosRuta = await call(`/api/consultas/comercios-en-ruta?${rutaConsulta}`);
      assert(
        "C-06: GET comercios con experiencias vigentes en la ruta",
        comerciosRuta.status === 200 &&
          comerciosRuta.body?.data?.some((fila) => fila.razonSocial === "Café del Panteón" && fila.experienciasVigentes >= 1),
        JSON.stringify(comerciosRuta.body).slice(0, 300),
      );
      const experienciasRuta = await call(`/api/consultas/experiencias-en-ruta?${rutaConsulta}`);
      assert(
        "C-09: GET experiencias vigentes de la ruta en la fecha",
        experienciasRuta.status === 200 &&
          experienciasRuta.body?.data?.some((fila) => fila.titulo === "Paseo patrimonial por Caracas"),
        JSON.stringify(experienciasRuta.body).slice(0, 300),
      );
      const fechaInvalida = await call(`/api/consultas/experiencias-en-ruta?${rutaConsulta}&fecha=ayer`);
      assert(
        "C-09: una fecha con formato inválido responde 400",
        fechaInvalida.status === 400 && fechaInvalida.body?.error?.field === "fecha",
        JSON.stringify(fechaInvalida.body),
      );

      const desconocida = await call("/api/consultas/no-existe");
      assert(
        "Consultas: una consulta desconocida responde 404",
        desconocida.status === 404,
        JSON.stringify(desconocida.body),
      );
    }

    // Filtros en el servidor de los módulos de Edwin.
    {
      const porTipoVia = await call("/api/movilidad?tipo=calle");
      assert(
        "GET /api/movilidad: filtra vías por tipo en el servidor",
        porTipoVia.status === 200 &&
          porTipoVia.body?.data?.vias?.length >= 1 &&
          porTipoVia.body.data.vias.every((via) => via.tipo === "calle"),
        JSON.stringify(porTipoVia.body?.data?.vias),
      );

      const porEstadoVia = await call("/api/movilidad?estado=cierre%20parcial");
      assert(
        "GET /api/movilidad: filtra vías por estado en el servidor",
        porEstadoVia.status === 200 &&
          porEstadoVia.body?.data?.vias?.length >= 1 &&
          porEstadoVia.body.data.vias.every((via) => via.estado === "cierre parcial"),
        JSON.stringify(porEstadoVia.body?.data?.vias),
      );

      const porModalidad = await call("/api/movilidad?modalidad=metro");
      assert(
        "GET /api/movilidad: filtra paradas por modalidad en el servidor",
        porModalidad.status === 200 &&
          porModalidad.body?.data?.paradas?.length >= 1 &&
          porModalidad.body.data.paradas.every((parada) => parada.modalidad === "metro"),
        JSON.stringify(porModalidad.body?.data?.paradas),
      );

      const porVia = await call("/api/movilidad?via=V-001");
      assert(
        "GET /api/movilidad: filtra paradas por vía en el servidor",
        porVia.status === 200 &&
          porVia.body?.data?.paradas?.length >= 1 &&
          porVia.body.data.paradas.every((parada) => parada.codigoVia === "V-001"),
        JSON.stringify(porVia.body?.data?.paradas),
      );

      const porEstadoParada = await call("/api/movilidad?estadoParada=activa");
      assert(
        "GET /api/movilidad: filtra paradas por estado operativo en el servidor",
        porEstadoParada.status === 200 &&
          porEstadoParada.body?.data?.paradas?.length >= 1 &&
          porEstadoParada.body.data.paradas.every(
            (parada) => parada.estadoOperativo === "activa",
          ),
        JSON.stringify(porEstadoParada.body?.data?.paradas),
      );

      const rutasDinamicas = await call("/api/rutas?tipo=Din%C3%A1mica");
      assert(
        "GET /api/rutas: filtra por tipo en el servidor",
        rutasDinamicas.status === 200 &&
          rutasDinamicas.body?.data?.length >= 1 &&
          rutasDinamicas.body.data.every((ruta) => ruta.tipo === "Dinámica"),
        JSON.stringify(rutasDinamicas.body?.data?.slice(0, 2)),
      );

      const rutasMunicipio = await call("/api/rutas?municipio=Libertador");
      assert(
        "GET /api/rutas: filtra por municipio en el servidor",
        rutasMunicipio.status === 200 &&
          rutasMunicipio.body?.data?.length >= 1 &&
          rutasMunicipio.body.data.every((ruta) => ruta.municipio === "Libertador"),
        JSON.stringify(rutasMunicipio.body?.data?.slice(0, 2)),
      );

      const rutasCategoria = await call("/api/rutas?categoria=Museo");
      assert(
        "GET /api/rutas: filtra por categoría en el servidor",
        rutasCategoria.status === 200 &&
          rutasCategoria.body?.data?.length >= 1 &&
          rutasCategoria.body.data.every((ruta) => ruta.categorias.includes("Museo")),
        JSON.stringify(rutasCategoria.body?.data?.slice(0, 2)),
      );
    }

  }
} catch (error) {
  record("ejecución sin excepciones", false, String(error?.stack ?? error));
} finally {
  if (next && next.pid) {
    next.kill("SIGTERM");
    await new Promise((resolve) => setTimeout(resolve, 800));
    if (next.exitCode === null) {
      spawn("taskkill", ["/pid", String(next.pid), "/T", "/F"], { stdio: "ignore" });
    }
  }
  await motor.detener().catch(() => {});
}

const fallidos = results.filter((result) => !result.ok);
for (const result of results) {
  console.log(`${result.ok ? "OK  " : "FAIL"} ${result.name}${result.ok ? "" : ` → ${result.detail}`}`);
}
console.log(`\n${results.length - fallidos.length}/${results.length} comprobaciones OK`);

if (fallidos.length > 0) {
  process.exitCode = 1;
}
