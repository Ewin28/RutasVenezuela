import {
  GRUPOS_SANGUINEOS,
  NIVELES_TERRITORIALES,
  RECURSOS,
  TIPOS_USUARIO,
  TIPOS_VALIDADOR,
  type Recurso,
} from "@/lib/actores-constantes";
import { db, withTransaction } from "@/lib/db";
import { hashearContrasena } from "@/lib/password";
import type { Queryable } from "@/server/queryable";
import {
  ValidationError,
  optionalString,
  requiredEnum,
  requiredNumber,
  requiredString,
} from "@/server/validation";

export type VisitanteDto = {
  tipoDocumento: "CEDULA" | "PASAPORTE";
  id: string;
  nroDocumento: string;
  nombres: string;
  apellidos: string;
  paisOrigen: string;
  idiomaNativo: string;
  telefonoEmergencia: string;
  grupoSanguineo: string;
  accesibilidad: string[];
};

export type GuiaDto = {
  id: string;
  idGuia: string;
  rtn: string;
  licencia: string;
  acreditacion: string;
  tarifaHora: string;
  aniosTrayectoria: number;
  zonaAsignada: string;
  especialidades: string[];
  idiomas: string[];
};

export type ComercioDto = {
  id: string;
  rif: string;
  razonSocial: string;
  categoriaComercial: string;
  aforo: number;
  permisoSanitario: string | null;
  cuentaBancaria: string;
  horario: string;
};

export type InstitucionDto = {
  id: string;
  rif: string;
  denominacion: string;
  nivelTerritorial: string;
  funcionarioEnlace: string;
  decretoAdscripcion: string;
};

export type ValidadorDto = {
  id: string;
  idValidador: string;
  tipo: string;
  rifComercio: string | null;
  idGuia: string | null;
  etiqueta: string;
};

export type UsuarioDto = {
  id: string;
  idUsuario: string;
  tipo: string;
  rifComercio: string | null;
  idGuia: string | null;
  nroDocumento: string | null;
  rifInstitucion: string | null;
  etiqueta: string;
};

export type OpcionActor = { id: string; etiqueta: string };

export type ActoresDto = {
  visitantes: VisitanteDto[];
  guias: GuiaDto[];
  comercios: ComercioDto[];
  instituciones: InstitucionDto[];
  validadores: ValidadorDto[];
  usuarios: UsuarioDto[];
  catalogos: {
    comercios: OpcionActor[];
    guias: OpcionActor[];
    visitantes: OpcionActor[];
    instituciones: OpcionActor[];
  };
};

export type ActorDto =
  | VisitanteDto
  | GuiaDto
  | ComercioDto
  | InstitucionDto
  | ValidadorDto
  | UsuarioDto;

type FilaVisitante = {
  documento_ref: string;
  tipo_documento: VisitanteDto["tipoDocumento"];
  nro_documento: string;
  nombres: string;
  apellidos: string;
  pais_origen: string;
  idioma_nativo: string;
  telefono_emergencia: string;
  grupo_sanguineo: string;
  accesibilidad: string[];
};

type FilaGuia = {
  id_guia: string;
  rtn: string;
  licencia: string;
  acreditacion: string;
  tarifa_hora: string;
  anios_trayectoria: number;
  zona_asignada: string;
  especialidades: string[];
  idiomas: string[];
};

type FilaComercio = {
  rif: string;
  razon_social: string;
  categoria_comercial: string;
  aforo: number;
  permiso_sanitario: string | null;
  cuenta_bancaria: string;
  horario: string;
};

type FilaInstitucion = {
  rif: string;
  denominacion: string;
  nivel_territorial: string;
  funcionario_enlace: string;
  decreto_adscripcion: string;
};

type FilaValidador = {
  id_validador: string;
  tipo: string;
  rif_comercio: string | null;
  id_guia: string | null;
  etiqueta: string | null;
};

type FilaUsuario = {
  id_usuario: string;
  tipo: string;
  rif_comercio: string | null;
  id_guia: string | null;
  nro_documento: string | null;
  rif_institucion: string | null;
  etiqueta: string | null;
};

const CONSULTA_VISITANTES = `
  SELECT v.documento_ref, v.tipo_documento, v.nro_documento, v.nombres, v.apellidos, v.pais_origen,
         v.idioma_nativo, v.telefono_emergencia, v.grupo_sanguineo,
         COALESCE((
           SELECT json_agg(a.necesidad ORDER BY a.necesidad)
             FROM visitante_accesibilidad a
            WHERE a.nro_documento = v.documento_ref
         ), '[]'::json) AS accesibilidad
    FROM visitante v
   ORDER BY v.documento_ref
`;

const CONSULTA_GUIAS = `
  SELECT g.id_guia, g.rtn, g.licencia, g.acreditacion, g.tarifa_hora,
         g.anios_trayectoria, g.zona_asignada,
         COALESCE((
           SELECT json_agg(e.especialidad ORDER BY e.especialidad)
             FROM guia_especialidad e
            WHERE e.id_guia = g.id_guia
         ), '[]'::json) AS especialidades,
         COALESCE((
           SELECT json_agg(i.idioma ORDER BY i.idioma)
             FROM guia_idioma i
            WHERE i.id_guia = g.id_guia
         ), '[]'::json) AS idiomas
    FROM guia g
   ORDER BY g.id_guia
`;

const CONSULTA_COMERCIOS = `
  SELECT c.rif, c.razon_social, c.categoria_comercial, c.aforo,
         c.permiso_sanitario, c.cuenta_bancaria, c.horario
    FROM comercio c
   ORDER BY c.rif
`;

const CONSULTA_INSTITUCIONES = `
  SELECT i.rif, i.denominacion, i.nivel_territorial, i.funcionario_enlace,
         i.decreto_adscripcion
    FROM institucion i
   ORDER BY i.rif
`;

const CONSULTA_VALIDADORES = `
  SELECT val.id_validador, val.tipo, val.rif_comercio, val.id_guia,
         COALESCE(c.razon_social, g.acreditacion) AS etiqueta
    FROM validador val
    LEFT JOIN comercio c ON c.rif = val.rif_comercio
    LEFT JOIN guia g ON g.id_guia = val.id_guia
   ORDER BY val.id_validador
`;

const CONSULTA_USUARIOS = `
  SELECT u.id_usuario, u.tipo, u.rif_comercio, u.id_guia,
         u.nro_documento, u.rif_institucion,
         COALESCE(c.razon_social,
                  g.acreditacion,
                  v.nombres || ' ' || v.apellidos,
                  i.denominacion) AS etiqueta
    FROM usuario u
    LEFT JOIN comercio c ON c.rif = u.rif_comercio
    LEFT JOIN guia g ON g.id_guia = u.id_guia
    LEFT JOIN visitante v ON v.documento_ref = u.nro_documento
    LEFT JOIN institucion i ON i.rif = u.rif_institucion
   ORDER BY u.id_usuario
`;

function mapVisitante(fila: FilaVisitante): VisitanteDto {
  return {
    id: fila.documento_ref,
    tipoDocumento: fila.tipo_documento,
    nroDocumento: fila.nro_documento,
    nombres: fila.nombres,
    apellidos: fila.apellidos,
    paisOrigen: fila.pais_origen,
    idiomaNativo: fila.idioma_nativo,
    telefonoEmergencia: fila.telefono_emergencia,
    grupoSanguineo: fila.grupo_sanguineo,
    accesibilidad: fila.accesibilidad,
  };
}

function mapGuia(fila: FilaGuia): GuiaDto {
  return {
    id: fila.id_guia,
    idGuia: fila.id_guia,
    rtn: fila.rtn,
    licencia: fila.licencia,
    acreditacion: fila.acreditacion,
    tarifaHora: fila.tarifa_hora,
    aniosTrayectoria: fila.anios_trayectoria,
    zonaAsignada: fila.zona_asignada,
    especialidades: fila.especialidades,
    idiomas: fila.idiomas,
  };
}

function mapComercio(fila: FilaComercio): ComercioDto {
  return {
    id: fila.rif,
    rif: fila.rif,
    razonSocial: fila.razon_social,
    categoriaComercial: fila.categoria_comercial,
    aforo: fila.aforo,
    permisoSanitario: fila.permiso_sanitario,
    cuentaBancaria: fila.cuenta_bancaria,
    horario: fila.horario,
  };
}

function mapInstitucion(fila: FilaInstitucion): InstitucionDto {
  return {
    id: fila.rif,
    rif: fila.rif,
    denominacion: fila.denominacion,
    nivelTerritorial: fila.nivel_territorial,
    funcionarioEnlace: fila.funcionario_enlace,
    decretoAdscripcion: fila.decreto_adscripcion,
  };
}

function mapValidador(fila: FilaValidador): ValidadorDto {
  return {
    id: fila.id_validador,
    idValidador: fila.id_validador,
    tipo: fila.tipo,
    rifComercio: fila.rif_comercio,
    idGuia: fila.id_guia,
    etiqueta: fila.etiqueta ?? "",
  };
}

function mapUsuario(fila: FilaUsuario): UsuarioDto {
  return {
    id: fila.id_usuario,
    idUsuario: fila.id_usuario,
    tipo: fila.tipo,
    rifComercio: fila.rif_comercio,
    idGuia: fila.id_guia,
    nroDocumento: fila.nro_documento,
    rifInstitucion: fila.rif_institucion,
    etiqueta: fila.etiqueta ?? "",
  };
}

export function parseRecurso(raw: string): Recurso {
  if (!RECURSOS.includes(raw as Recurso)) {
    throw new ValidationError(
      "recurso",
      `El recurso debe ser uno de: ${RECURSOS.join(", ")}.`,
    );
  }
  return raw as Recurso;
}

export async function listarActores(executor: Queryable = db): Promise<ActoresDto> {
  const [visitantes, guias, comercios, instituciones, validadores, usuarios] =
    await Promise.all([
      executor.query<FilaVisitante>(CONSULTA_VISITANTES),
      executor.query<FilaGuia>(CONSULTA_GUIAS),
      executor.query<FilaComercio>(CONSULTA_COMERCIOS),
      executor.query<FilaInstitucion>(CONSULTA_INSTITUCIONES),
      executor.query<FilaValidador>(CONSULTA_VALIDADORES),
      executor.query<FilaUsuario>(CONSULTA_USUARIOS),
    ]);

  const listaVisitantes = visitantes.rows.map(mapVisitante);
  const listaGuias = guias.rows.map(mapGuia);
  const listaComercios = comercios.rows.map(mapComercio);
  const listaInstituciones = instituciones.rows.map(mapInstitucion);

  return {
    visitantes: listaVisitantes,
    guias: listaGuias,
    comercios: listaComercios,
    instituciones: listaInstituciones,
    validadores: validadores.rows.map(mapValidador),
    usuarios: usuarios.rows.map(mapUsuario),
    catalogos: {
      comercios: listaComercios.map((comercio) => ({
        id: comercio.rif,
        etiqueta: `${comercio.rif} — ${comercio.razonSocial}`,
      })),
      guias: listaGuias.map((guia) => ({
        id: guia.idGuia,
        etiqueta: `${guia.idGuia} — ${guia.acreditacion}`,
      })),
      visitantes: listaVisitantes.map((visitante) => ({
        id: visitante.id,
        etiqueta: `${visitante.id} — ${visitante.nombres} ${visitante.apellidos}`,
      })),
      instituciones: listaInstituciones.map((institucion) => ({
        id: institucion.rif,
        etiqueta: `${institucion.rif} — ${institucion.denominacion}`,
      })),
    },
  };
}

function leerObjeto(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new ValidationError("body", "El cuerpo debe ser un objeto JSON.");
  }
  return input as Record<string, unknown>;
}

function texto(body: Record<string, unknown>, campo: string, maximo = 200): string {
  return requiredString(body[campo], campo, maximo);
}

function textoOpcional(
  body: Record<string, unknown>,
  campo: string,
  maximo = 200,
): string | undefined {
  return optionalString(body[campo], campo, maximo);
}

function entero(body: Record<string, unknown>, campo: string, minimo: number): number {
  const valor = requiredNumber(body[campo], campo);
  if (!Number.isInteger(valor) || valor < minimo) {
    throw new ValidationError(
      campo,
      `El campo "${campo}" debe ser un entero mayor o igual a ${minimo}.`,
    );
  }
  return valor;
}

function listaOpcional(
  body: Record<string, unknown>,
  campo: string,
  maximo = 120,
): string[] | undefined {
  const valor = body[campo];
  if (valor === undefined || valor === null) return undefined;
  if (!Array.isArray(valor)) {
    throw new ValidationError(campo, `El campo "${campo}" debe ser una lista.`);
  }
  return valor.map((item, indice) =>
    requiredString(item, `${campo}[${indice}]`, maximo),
  );
}

export type DatosVisitante = {
  tipoDocumento: VisitanteDto["tipoDocumento"];
  nroDocumento: string;
  nombres: string;
  apellidos: string;
  paisOrigen: string;
  idiomaNativo: string;
  telefonoEmergencia: string;
  grupoSanguineo: string;
  accesibilidad: string[] | undefined;
};

function parsearVisitante(input: unknown): DatosVisitante {
  const body = leerObjeto(input);
  const documento = texto(body, "nroDocumento", 32);
  const conTipo = body.tipoDocumento !== undefined;
  const tipoDocumento = conTipo
    ? requiredEnum(body.tipoDocumento, "tipoDocumento", ["CEDULA", "PASAPORTE"] as const)
    : /^P-/i.test(documento) ? "PASAPORTE" : "CEDULA";
  const nroDocumento = requiredString(
    !conTipo && tipoDocumento === "PASAPORTE" ? documento.slice(2) : documento, "nroDocumento", 30,
  );
  return {
    tipoDocumento,
    nroDocumento,
    nombres: texto(body, "nombres", 80),
    apellidos: texto(body, "apellidos", 80),
    paisOrigen: texto(body, "paisOrigen", 60),
    idiomaNativo: texto(body, "idiomaNativo", 40),
    telefonoEmergencia: texto(body, "telefonoEmergencia", 30),
    grupoSanguineo: requiredEnum(
      body.grupoSanguineo,
      "grupoSanguineo",
      GRUPOS_SANGUINEOS,
    ),
    accesibilidad: listaOpcional(body, "accesibilidad", 60),
  };
}

export type DatosGuia = {
  idGuia: string;
  rtn: string;
  licencia: string;
  acreditacion: string;
  tarifaHora: number;
  aniosTrayectoria: number;
  zonaAsignada: string;
  especialidades: string[] | undefined;
  idiomas: string[] | undefined;
};

function parsearGuia(input: unknown): DatosGuia {
  const body = leerObjeto(input);
  const tarifaHora = requiredNumber(body.tarifaHora, "tarifaHora");
  if (tarifaHora < 0) {
    throw new ValidationError("tarifaHora", "La tarifa por hora no puede ser negativa.");
  }
  return {
    idGuia: texto(body, "idGuia", 20),
    rtn: texto(body, "rtn", 20),
    licencia: texto(body, "licencia", 30),
    acreditacion: texto(body, "acreditacion", 120),
    tarifaHora,
    aniosTrayectoria: entero(body, "aniosTrayectoria", 0),
    zonaAsignada: texto(body, "zonaAsignada", 80),
    especialidades: listaOpcional(body, "especialidades", 60),
    idiomas: listaOpcional(body, "idiomas", 40),
  };
}

export type DatosComercio = {
  rif: string;
  razonSocial: string;
  categoriaComercial: string;
  aforo: number;
  permisoSanitario: string | null;
  cuentaBancaria: string;
  horario: string;
};

function parsearComercio(input: unknown): DatosComercio {
  const body = leerObjeto(input);
  return {
    rif: texto(body, "rif", 20),
    razonSocial: texto(body, "razonSocial", 120),
    categoriaComercial: texto(body, "categoriaComercial", 40),
    aforo: entero(body, "aforo", 1),
    permisoSanitario: textoOpcional(body, "permisoSanitario", 60) ?? null,
    cuentaBancaria: texto(body, "cuentaBancaria", 40),
    horario: texto(body, "horario", 120),
  };
}

export type DatosInstitucion = {
  rif: string;
  denominacion: string;
  nivelTerritorial: string;
  funcionarioEnlace: string;
  decretoAdscripcion: string;
};

function parsearInstitucion(input: unknown): DatosInstitucion {
  const body = leerObjeto(input);
  return {
    rif: texto(body, "rif", 20),
    denominacion: texto(body, "denominacion", 120),
    nivelTerritorial: requiredEnum(
      body.nivelTerritorial,
      "nivelTerritorial",
      NIVELES_TERRITORIALES,
    ),
    funcionarioEnlace: texto(body, "funcionarioEnlace", 120),
    decretoAdscripcion: texto(body, "decretoAdscripcion", 60),
  };
}

export type DatosValidador = {
  idValidador: string;
  tipo: string;
  rifComercio: string | null;
  idGuia: string | null;
};

function parsearValidador(input: unknown): DatosValidador {
  const body = leerObjeto(input);
  const tipo = requiredEnum(body.tipo, "tipo", TIPOS_VALIDADOR);
  return {
    idValidador: texto(body, "idValidador", 20),
    tipo,
    rifComercio: tipo === "COMERCIO" ? texto(body, "rifComercio", 20) : null,
    idGuia: tipo === "GUIA" ? texto(body, "idGuia", 20) : null,
  };
}

export type DatosUsuario = {
  idUsuario: string;
  tipo: string;
  rifComercio: string | null;
  idGuia: string | null;
  nroDocumento: string | null;
  rifInstitucion: string | null;
  contrasena: string | undefined;
};

function parsearUsuario(input: unknown, creando: boolean): DatosUsuario {
  const body = leerObjeto(input);
  const tipo = requiredEnum(body.tipo, "tipo", TIPOS_USUARIO);

  const datos: DatosUsuario = {
    idUsuario: texto(body, "idUsuario", 30),
    tipo,
    rifComercio: null,
    idGuia: null,
    nroDocumento: null,
    rifInstitucion: null,
    contrasena: creando
      ? texto(body, "contrasena", 200)
      : textoOpcional(body, "contrasena", 200),
  };

  switch (tipo) {
    case "COMERCIO":
      datos.rifComercio = texto(body, "rifComercio", 20);
      break;
    case "GUIA":
      datos.idGuia = texto(body, "idGuia", 20);
      break;
    case "VISITANTE":
      datos.nroDocumento = texto(body, "nroDocumento", 32);
      break;
    case "INSTITUCION":
      datos.rifInstitucion = texto(body, "rifInstitucion", 20);
      break;
  }

  if (datos.contrasena !== undefined && datos.contrasena.length < 6) {
    throw new ValidationError(
      "contrasena",
      "La contraseña debe tener al menos 6 caracteres.",
    );
  }

  return datos;
}

async function reemplazarHijos(
  tx: Queryable,
  tabla: string,
  columnaClave: string,
  columnaValor: string,
  clave: string,
  valores: string[],
): Promise<void> {
  await tx.query(`DELETE FROM ${tabla} WHERE ${columnaClave} = $1`, [clave]);
  for (const valor of valores) {
    await tx.query(
      `INSERT INTO ${tabla} (${columnaClave}, ${columnaValor}) VALUES ($1, $2)`,
      [clave, valor],
    );
  }
}

async function leerVisitante(tx: Queryable, clave: string): Promise<VisitanteDto> {
  const filas = await tx.query<FilaVisitante>(
    CONSULTA_VISITANTES.replace("ORDER BY v.documento_ref", "WHERE v.documento_ref = $1"),
    [clave],
  );
  const fila = filas.rows[0];
  if (!fila) throw new Error("El visitante se guardó pero no se pudo leer de vuelta.");
  return mapVisitante(fila);
}

async function leerGuia(tx: Queryable, clave: string): Promise<GuiaDto> {
  const filas = await tx.query<FilaGuia>(
    CONSULTA_GUIAS.replace("ORDER BY g.id_guia", "WHERE g.id_guia = $1"),
    [clave],
  );
  const fila = filas.rows[0];
  if (!fila) throw new Error("El guía se guardó pero no se pudo leer de vuelta.");
  return mapGuia(fila);
}

async function leerComercio(tx: Queryable, clave: string): Promise<ComercioDto> {
  const filas = await tx.query<FilaComercio>(
    CONSULTA_COMERCIOS.replace("ORDER BY c.rif", "WHERE c.rif = $1"),
    [clave],
  );
  const fila = filas.rows[0];
  if (!fila) throw new Error("El comercio se guardó pero no se pudo leer de vuelta.");
  return mapComercio(fila);
}

async function leerInstitucion(tx: Queryable, clave: string): Promise<InstitucionDto> {
  const filas = await tx.query<FilaInstitucion>(
    CONSULTA_INSTITUCIONES.replace("ORDER BY i.rif", "WHERE i.rif = $1"),
    [clave],
  );
  const fila = filas.rows[0];
  if (!fila) throw new Error("La institución se guardó pero no se pudo leer de vuelta.");
  return mapInstitucion(fila);
}

async function leerValidador(tx: Queryable, clave: string): Promise<ValidadorDto> {
  const filas = await tx.query<FilaValidador>(
    CONSULTA_VALIDADORES.replace(
      "ORDER BY val.id_validador",
      "WHERE val.id_validador = $1",
    ),
    [clave],
  );
  const fila = filas.rows[0];
  if (!fila) throw new Error("El validador se guardó pero no se pudo leer de vuelta.");
  return mapValidador(fila);
}

async function leerUsuario(tx: Queryable, clave: string): Promise<UsuarioDto> {
  const filas = await tx.query<FilaUsuario>(
    CONSULTA_USUARIOS.replace("ORDER BY u.id_usuario", "WHERE u.id_usuario = $1"),
    [clave],
  );
  const fila = filas.rows[0];
  if (!fila) throw new Error("El usuario se guardó pero no se pudo leer de vuelta.");
  return mapUsuario(fila);
}

async function crearVisitanteEnTx(tx: Queryable, input: unknown): Promise<VisitanteDto> {
  const datos = parsearVisitante(input);
  const { rows: [fila] } = await tx.query<{ documento_ref: string }>(
    `INSERT INTO visitante
       (nro_documento, nombres, apellidos, pais_origen, idioma_nativo,
        telefono_emergencia, grupo_sanguineo, tipo_documento)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING documento_ref`,
    [
      datos.nroDocumento,
      datos.nombres,
      datos.apellidos,
      datos.paisOrigen,
      datos.idiomaNativo,
      datos.telefonoEmergencia,
      datos.grupoSanguineo,
      datos.tipoDocumento,
    ],
  );
  await reemplazarHijos(
    tx,
    "visitante_accesibilidad",
    "nro_documento",
    "necesidad",
    fila.documento_ref,
    datos.accesibilidad ?? [],
  );
  return leerVisitante(tx, fila.documento_ref);
}

async function actualizarVisitanteEnTx(
  tx: Queryable,
  clave: string,
  input: unknown,
): Promise<VisitanteDto | null> {
  const datos = parsearVisitante(input);
  const resultado = await tx.query<{ documento_ref: string }>(
    `UPDATE visitante
        SET nro_documento = $1, nombres = $2, apellidos = $3, pais_origen = $4,
            idioma_nativo = $5, telefono_emergencia = $6, grupo_sanguineo = $7, tipo_documento = $8
      WHERE documento_ref = $9
      RETURNING documento_ref`,
    [
      datos.nroDocumento,
      datos.nombres,
      datos.apellidos,
      datos.paisOrigen,
      datos.idiomaNativo,
      datos.telefonoEmergencia,
      datos.grupoSanguineo,
      datos.tipoDocumento,
      clave,
    ],
  );
  if (resultado.rows.length === 0) return null;
  if (datos.accesibilidad !== undefined) {
    await reemplazarHijos(
      tx,
      "visitante_accesibilidad",
      "nro_documento",
      "necesidad",
      resultado.rows[0].documento_ref,
      datos.accesibilidad,
    );
  }
  return leerVisitante(tx, resultado.rows[0].documento_ref);
}

async function crearGuiaEnTx(tx: Queryable, input: unknown): Promise<GuiaDto> {
  const datos = parsearGuia(input);
  await tx.query(
    `INSERT INTO guia
       (id_guia, rtn, licencia, acreditacion, tarifa_hora, anios_trayectoria,
        zona_asignada)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      datos.idGuia,
      datos.rtn,
      datos.licencia,
      datos.acreditacion,
      datos.tarifaHora,
      datos.aniosTrayectoria,
      datos.zonaAsignada,
    ],
  );
  await reemplazarHijos(
    tx,
    "guia_especialidad",
    "id_guia",
    "especialidad",
    datos.idGuia,
    datos.especialidades ?? [],
  );
  await reemplazarHijos(
    tx,
    "guia_idioma",
    "id_guia",
    "idioma",
    datos.idGuia,
    datos.idiomas ?? [],
  );
  return leerGuia(tx, datos.idGuia);
}

async function actualizarGuiaEnTx(
  tx: Queryable,
  clave: string,
  input: unknown,
): Promise<GuiaDto | null> {
  const datos = parsearGuia(input);
  const resultado = await tx.query(
    `UPDATE guia
        SET id_guia = $1, rtn = $2, licencia = $3, acreditacion = $4,
            tarifa_hora = $5, anios_trayectoria = $6, zona_asignada = $7
      WHERE id_guia = $8
      RETURNING id_guia`,
    [
      datos.idGuia,
      datos.rtn,
      datos.licencia,
      datos.acreditacion,
      datos.tarifaHora,
      datos.aniosTrayectoria,
      datos.zonaAsignada,
      clave,
    ],
  );
  if (resultado.rows.length === 0) return null;
  if (datos.especialidades !== undefined) {
    await reemplazarHijos(
      tx,
      "guia_especialidad",
      "id_guia",
      "especialidad",
      datos.idGuia,
      datos.especialidades,
    );
  }
  if (datos.idiomas !== undefined) {
    await reemplazarHijos(
      tx,
      "guia_idioma",
      "id_guia",
      "idioma",
      datos.idGuia,
      datos.idiomas,
    );
  }
  return leerGuia(tx, datos.idGuia);
}

async function crearComercioEnTx(tx: Queryable, input: unknown): Promise<ComercioDto> {
  const datos = parsearComercio(input);
  await tx.query(
    `INSERT INTO comercio
       (rif, razon_social, categoria_comercial, aforo, permiso_sanitario,
        cuenta_bancaria, horario)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      datos.rif,
      datos.razonSocial,
      datos.categoriaComercial,
      datos.aforo,
      datos.permisoSanitario,
      datos.cuentaBancaria,
      datos.horario,
    ],
  );
  return leerComercio(tx, datos.rif);
}

async function actualizarComercioEnTx(
  tx: Queryable,
  clave: string,
  input: unknown,
): Promise<ComercioDto | null> {
  const datos = parsearComercio(input);
  const resultado = await tx.query(
    `UPDATE comercio
        SET rif = $1, razon_social = $2, categoria_comercial = $3, aforo = $4,
            permiso_sanitario = $5, cuenta_bancaria = $6, horario = $7
      WHERE rif = $8
      RETURNING rif`,
    [
      datos.rif,
      datos.razonSocial,
      datos.categoriaComercial,
      datos.aforo,
      datos.permisoSanitario,
      datos.cuentaBancaria,
      datos.horario,
      clave,
    ],
  );
  if (resultado.rows.length === 0) return null;
  return leerComercio(tx, datos.rif);
}

async function crearInstitucionEnTx(
  tx: Queryable,
  input: unknown,
): Promise<InstitucionDto> {
  const datos = parsearInstitucion(input);
  await tx.query(
    `INSERT INTO institucion
       (rif, denominacion, nivel_territorial, funcionario_enlace,
        decreto_adscripcion)
     VALUES ($1, $2, $3, $4, $5)`,
    [
      datos.rif,
      datos.denominacion,
      datos.nivelTerritorial,
      datos.funcionarioEnlace,
      datos.decretoAdscripcion,
    ],
  );
  return leerInstitucion(tx, datos.rif);
}

async function actualizarInstitucionEnTx(
  tx: Queryable,
  clave: string,
  input: unknown,
): Promise<InstitucionDto | null> {
  const datos = parsearInstitucion(input);
  const resultado = await tx.query(
    `UPDATE institucion
        SET rif = $1, denominacion = $2, nivel_territorial = $3,
            funcionario_enlace = $4, decreto_adscripcion = $5
      WHERE rif = $6
      RETURNING rif`,
    [
      datos.rif,
      datos.denominacion,
      datos.nivelTerritorial,
      datos.funcionarioEnlace,
      datos.decretoAdscripcion,
      clave,
    ],
  );
  if (resultado.rows.length === 0) return null;
  return leerInstitucion(tx, datos.rif);
}

async function crearValidadorEnTx(
  tx: Queryable,
  input: unknown,
): Promise<ValidadorDto> {
  const datos = parsearValidador(input);
  await tx.query(
    `INSERT INTO validador (id_validador, tipo, rif_comercio, id_guia)
     VALUES ($1, $2, $3, $4)`,
    [datos.idValidador, datos.tipo, datos.rifComercio, datos.idGuia],
  );
  return leerValidador(tx, datos.idValidador);
}

async function actualizarValidadorEnTx(
  tx: Queryable,
  clave: string,
  input: unknown,
): Promise<ValidadorDto | null> {
  const datos = parsearValidador(input);
  const resultado = await tx.query(
    `UPDATE validador
        SET id_validador = $1, tipo = $2, rif_comercio = $3, id_guia = $4
      WHERE id_validador = $5
      RETURNING id_validador`,
    [datos.idValidador, datos.tipo, datos.rifComercio, datos.idGuia, clave],
  );
  if (resultado.rows.length === 0) return null;
  return leerValidador(tx, datos.idValidador);
}

async function crearUsuarioEnTx(tx: Queryable, input: unknown): Promise<UsuarioDto> {
  const datos = parsearUsuario(input, true);
  await tx.query(
    `INSERT INTO usuario
       (id_usuario, contrasena, tipo, rif_comercio, id_guia, nro_documento,
        rif_institucion)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      datos.idUsuario,
      hashearContrasena(datos.contrasena ?? ""),
      datos.tipo,
      datos.rifComercio,
      datos.idGuia,
      datos.nroDocumento,
      datos.rifInstitucion,
    ],
  );
  return leerUsuario(tx, datos.idUsuario);
}

async function actualizarUsuarioEnTx(
  tx: Queryable,
  clave: string,
  input: unknown,
): Promise<UsuarioDto | null> {
  const datos = parsearUsuario(input, false);

  const asignaciones = [
    "id_usuario = $1",
    "tipo = $2",
    "rif_comercio = $3",
    "id_guia = $4",
    "nro_documento = $5",
    "rif_institucion = $6",
  ];
  const parametros: unknown[] = [
    datos.idUsuario,
    datos.tipo,
    datos.rifComercio,
    datos.idGuia,
    datos.nroDocumento,
    datos.rifInstitucion,
  ];

  if (datos.contrasena) {
    parametros.push(hashearContrasena(datos.contrasena));
    asignaciones.push(`contrasena = $${parametros.length}`);
  }

  parametros.push(clave);
  const resultado = await tx.query(
    `UPDATE usuario
        SET ${asignaciones.join(", ")}
      WHERE id_usuario = $${parametros.length}
      RETURNING id_usuario`,
    parametros,
  );
  if (resultado.rows.length === 0) return null;
  return leerUsuario(tx, datos.idUsuario);
}

async function crearEnTx(
  tx: Queryable,
  recurso: Recurso,
  input: unknown,
): Promise<ActorDto> {
  switch (recurso) {
    case "visitantes":
      return crearVisitanteEnTx(tx, input);
    case "guias":
      return crearGuiaEnTx(tx, input);
    case "comercios":
      return crearComercioEnTx(tx, input);
    case "instituciones":
      return crearInstitucionEnTx(tx, input);
    case "validadores":
      return crearValidadorEnTx(tx, input);
    case "usuarios":
      return crearUsuarioEnTx(tx, input);
  }
}

async function actualizarEnTx(
  tx: Queryable,
  recurso: Recurso,
  clave: string,
  input: unknown,
): Promise<ActorDto | null> {
  switch (recurso) {
    case "visitantes":
      return actualizarVisitanteEnTx(tx, clave, input);
    case "guias":
      return actualizarGuiaEnTx(tx, clave, input);
    case "comercios":
      return actualizarComercioEnTx(tx, clave, input);
    case "instituciones":
      return actualizarInstitucionEnTx(tx, clave, input);
    case "validadores":
      return actualizarValidadorEnTx(tx, clave, input);
    case "usuarios":
      return actualizarUsuarioEnTx(tx, clave, input);
  }
}

export async function crearActor(
  recurso: Recurso,
  input: unknown,
  executor?: Queryable,
): Promise<ActorDto> {
  if (executor) return crearEnTx(executor, recurso, input);
  return withTransaction((tx) => crearEnTx(tx, recurso, input));
}

export async function actualizarActor(
  recurso: Recurso,
  clave: string,
  input: unknown,
  executor?: Queryable,
): Promise<ActorDto | null> {
  if (executor) return actualizarEnTx(executor, recurso, clave, input);
  return withTransaction((tx) => actualizarEnTx(tx, recurso, clave, input));
}

async function buscarEnTx(
  tx: Queryable,
  recurso: Recurso,
  clave: string,
): Promise<ActorDto | null> {
  switch (recurso) {
    case "visitantes": {
      const filas = await tx.query<FilaVisitante>(
        CONSULTA_VISITANTES.replace(
          "ORDER BY v.documento_ref",
          "WHERE v.documento_ref = $1",
        ),
        [clave],
      );
      return filas.rows[0] ? mapVisitante(filas.rows[0]) : null;
    }
    case "guias": {
      const filas = await tx.query<FilaGuia>(
        CONSULTA_GUIAS.replace("ORDER BY g.id_guia", "WHERE g.id_guia = $1"),
        [clave],
      );
      return filas.rows[0] ? mapGuia(filas.rows[0]) : null;
    }
    case "comercios": {
      const filas = await tx.query<FilaComercio>(
        CONSULTA_COMERCIOS.replace("ORDER BY c.rif", "WHERE c.rif = $1"),
        [clave],
      );
      return filas.rows[0] ? mapComercio(filas.rows[0]) : null;
    }
    case "instituciones": {
      const filas = await tx.query<FilaInstitucion>(
        CONSULTA_INSTITUCIONES.replace("ORDER BY i.rif", "WHERE i.rif = $1"),
        [clave],
      );
      return filas.rows[0] ? mapInstitucion(filas.rows[0]) : null;
    }
    case "validadores": {
      const filas = await tx.query<FilaValidador>(
        CONSULTA_VALIDADORES.replace(
          "ORDER BY val.id_validador",
          "WHERE val.id_validador = $1",
        ),
        [clave],
      );
      return filas.rows[0] ? mapValidador(filas.rows[0]) : null;
    }
    case "usuarios": {
      const filas = await tx.query<FilaUsuario>(
        CONSULTA_USUARIOS.replace("ORDER BY u.id_usuario", "WHERE u.id_usuario = $1"),
        [clave],
      );
      return filas.rows[0] ? mapUsuario(filas.rows[0]) : null;
    }
  }
}

export async function obtenerActor(
  recurso: Recurso,
  clave: string,
  executor: Queryable = db,
): Promise<ActorDto | null> {
  return buscarEnTx(executor, recurso, clave);
}

function esViolacionDeDependencia(error: unknown): boolean {
  const codigo = (error as { code?: string } | null)?.code;
  return codigo === "23503" || codigo === "23001";
}

const MENSAJES_DE_DEPENDENCIA: Record<Recurso, string> = {
  visitantes:
    "No se puede eliminar el visitante porque tiene credenciales, evaluaciones o una cuenta de usuario asociadas.",
  guias:
    "No se puede eliminar el guía porque tiene rutas, experiencias, credenciales, validadores o una cuenta de usuario asociados.",
  comercios:
    "No se puede eliminar el comercio porque tiene experiencias o una cuenta de usuario asociadas.",
  instituciones:
    "No se puede eliminar la institución porque tiene incidencias o una cuenta de usuario asociadas.",
  validadores:
    "No se puede eliminar el validador porque tiene experiencias o credenciales asociadas.",
  usuarios:
    "No se puede eliminar el usuario porque tiene incidencias o evaluaciones asociadas.",
};

async function eliminarEnTx(
  tx: Queryable,
  recurso: Recurso,
  clave: string,
): Promise<boolean> {
  const sentencias: Record<Recurso, string> = {
    visitantes: "DELETE FROM visitante WHERE documento_ref = $1 RETURNING documento_ref",
    guias: "DELETE FROM guia WHERE id_guia = $1 RETURNING id_guia",
    comercios: "DELETE FROM comercio WHERE rif = $1 RETURNING rif",
    instituciones: "DELETE FROM institucion WHERE rif = $1 RETURNING rif",
    validadores:
      "DELETE FROM validador WHERE id_validador = $1 RETURNING id_validador",
    usuarios: "DELETE FROM usuario WHERE id_usuario = $1 RETURNING id_usuario",
  };

  try {
    const resultado = await tx.query(sentencias[recurso], [clave]);
    return resultado.rows.length > 0;
  } catch (error) {
    if (esViolacionDeDependencia(error)) {
      throw new ValidationError("clave", MENSAJES_DE_DEPENDENCIA[recurso]);
    }
    throw error;
  }
}

export async function eliminarActor(
  recurso: Recurso,
  clave: string,
  executor?: Queryable,
): Promise<boolean> {
  if (executor) return eliminarEnTx(executor, recurso, clave);
  return withTransaction((tx) => eliminarEnTx(tx, recurso, clave));
}
