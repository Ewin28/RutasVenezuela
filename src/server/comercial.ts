import { db, withTransaction } from "@/lib/db";
import { ESTADOS_CREDENCIAL, type CatalogosComerciales, type Credencial, type Experiencia } from "@/lib/comercial";
import type { OpcionRuta } from "@/lib/rutas";
import { claveFirmaCredencial, firmarCredencial } from "@/server/firma-credencial";
import { claveHitoRuta, claveRuta, listRutas } from "@/server/rutas";
import type { Queryable } from "@/server/queryable";
import {
  optionalStringArray, requiredEnum, requiredString, ValidationError,
} from "@/server/validation";

const hoy = "(CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas')::date";

function fecha(valor: unknown, campo: string) {
  const texto = requiredString(valor, campo, 10);
  const parsed = new Date(`${texto}T00:00:00Z`);
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(texto) || Number.isNaN(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== texto) {
    throw new ValidationError(campo, "Selecciona una fecha válida.");
  }
  return texto;
}

function numero(valor: unknown, campo: string, min: number, max: number, entero = false) {
  if (typeof valor !== "number" || !Number.isFinite(valor) || valor < min || valor > max ||
      (entero && !Number.isInteger(valor))) {
    throw new ValidationError(campo, `Ingresa un número ${entero ? "entero " : ""}entre ${min} y ${max}.`);
  }
  return valor;
}

const MONTO_MAX = 9_999_999_999.99;

export function idExperiencia(valor: unknown): number {
  if (typeof valor === "string" && /^[1-9]\d{0,9}$/.test(valor)) valor = Number(valor);
  return numero(valor, "experiencia", 1, 2147483647, true);
}

function codigo(valor: unknown, campo: string, max: number) {
  const resultado = requiredString(valor, campo, max).toUpperCase();
  if (!/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(resultado) || resultado.length > max) {
    throw new ValidationError(campo, "Usa letras, números y guiones entre grupos.");
  }
  return resultado;
}

export function codigoCredencial(valor: unknown) {
  return codigo(valor, "codigo", 40);
}

const seleccionarExperiencia = `
  SELECT e.id_experiencia AS id, e.titulo, e.fecha_activacion::text AS activacion,
    e.fecha_vencimiento::text AS vencimiento, e.descripcion, e.precio_total::float8 AS precio,
    e.cupo_max AS cupo, e.porcentaje_descuento::float8 AS descuento, coalesce(e.codigo_promocional, '') AS promo,
    e.rif_comercio AS comercio, c.razon_social AS "nombreComercio", e.id_guia AS guia,
    json_build_array(e.nombre_ruta, e.municipio_ruta, e.estado_ruta) AS ruta,
    e.nombre_ruta AS "nombreRuta", ${hoy} BETWEEN e.fecha_activacion AND e.fecha_vencimiento AS vigente,
    coalesce((
      SELECT json_agg(json_build_array(h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado)
                      ORDER BY h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado)
      FROM experiencia_incluye_hito h WHERE h.id_experiencia = e.id_experiencia
    ), '[]'::json) AS hitos
  FROM experiencia e JOIN comercio c ON c.rif = e.rif_comercio`;

type ExperienciaFila = Omit<Experiencia, "ruta" | "hitos"> & { ruta: string[]; hitos: string[][] };

function experienciaDto({ ruta, hitos, ...fila }: ExperienciaFila): Experiencia {
  return { ...fila, ruta: JSON.stringify(ruta), hitos: hitos.map((hito) => JSON.stringify(hito)) };
}

export async function listarExperiencias(filtros = new URLSearchParams()) {
  const vigente = filtros.get("vigente");
  const soloVigentes = vigente ? requiredEnum(vigente, "vigente", ["true", "false"] as const) === "true" : null;
  const { rows } = await db.query<ExperienciaFila>(`${seleccionarExperiencia}
      WHERE ($1::boolean IS NULL OR (${hoy} BETWEEN e.fecha_activacion AND e.fecha_vencimiento) = $1)
      ORDER BY e.fecha_activacion DESC, e.titulo, e.id_experiencia`, [soloVigentes]);
  return rows.map(experienciaDto);
}

export async function getExperiencia(id: number, executor: Queryable = db) {
  const { rows } = await executor.query<ExperienciaFila>(`${seleccionarExperiencia} WHERE e.id_experiencia = $1`, [id]);
  return rows[0] ? experienciaDto(rows[0]) : null;
}

export async function guardarExperiencia(body: Record<string, unknown>, anterior?: number) {
  const titulo = requiredString(body.titulo, "titulo", 120);
  const descripcion = requiredString(body.descripcion, "descripcion", 4000);
  const activacion = fecha(body.activacion, "activacion");
  const vencimiento = fecha(body.vencimiento, "vencimiento");
  const precio = numero(body.precio, "precio", 0, MONTO_MAX);
  const cupo = numero(body.cupo, "cupo", 1, 2147483647, true);
  const descuento = numero(body.descuento, "descuento", 0, 100);
  const promo = body.promo === "" || body.promo == null ? null : codigo(body.promo, "promo", 30);
  const comercio = requiredString(body.comercio, "comercio", 20);
  const guia = requiredString(body.guia, "guia", 20);
  const ruta = claveRuta(requiredString(body.ruta, "ruta", 1800));
  const hitos = [...new Set(optionalStringArray(body.hitos, "hitos", 1800) ?? [])].map(claveHitoRuta);
  if (!hitos.length) throw new ValidationError("hitos", "Agrega al menos un hito de la ruta.");
  const params = [titulo, activacion, vencimiento, descripcion, precio, cupo, descuento, promo, comercio, guia, ...ruta];

  return withTransaction(async (tx) => {
    const { rows } = anterior === undefined
      ? await tx.query<{ id: number }>(`INSERT INTO experiencia
        (titulo, fecha_activacion, fecha_vencimiento, descripcion, precio_total, cupo_max,
         porcentaje_descuento, codigo_promocional, rif_comercio, id_guia, nombre_ruta, municipio_ruta, estado_ruta)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        RETURNING id_experiencia AS id`, params)
      : await tx.query<{ id: number }>(`UPDATE experiencia SET
         (titulo, fecha_activacion, fecha_vencimiento, descripcion, precio_total, cupo_max,
          porcentaje_descuento, codigo_promocional, rif_comercio, id_guia, nombre_ruta, municipio_ruta, estado_ruta) =
         ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        WHERE id_experiencia = $14 RETURNING id_experiencia AS id`, [...params, anterior]);
    if (!rows.length) return null;

    const id = rows[0].id;
    const hitosJson = JSON.stringify(hitos);
    if (anterior !== undefined) {
      await tx.query(`DELETE FROM experiencia_incluye_hito h WHERE h.id_experiencia = $1
        AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements($2::jsonb) AS nuevos(clave)
          WHERE nuevos.clave = jsonb_build_array(h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado))`,
      [id, hitosJson]);
    }
    await tx.query(`INSERT INTO experiencia_incluye_hito
      (id_experiencia, nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
      SELECT $1, clave->>0, clave->>1, clave->>2, clave->>3 FROM jsonb_array_elements($2::jsonb) AS nuevos(clave)
      ON CONFLICT DO NOTHING`, [id, hitosJson]);
    return getExperiencia(id, tx);
  });
}

export async function borrarExperiencia(id: number) {
  const { rows } = await db.query("DELETE FROM experiencia WHERE id_experiencia = $1 RETURNING id_experiencia", [id]);
  return rows.length > 0;
}

type CredencialFila = Omit<Credencial, "hito"> & { hito: string[] };
const seleccionarCredencial = `
  SELECT c.codigo, c.nro_documento AS visitante, concat_ws(' ', v.nombres, v.apellidos) AS "nombreVisitante",
    e.titulo AS "tituloExperiencia", c.id_experiencia AS experiencia, c.nombre_hito AS "nombreHito",
    json_build_array(c.nombre_hito, c.nombre_parroquia, c.nombre_municipio, c.nombre_estado) AS hito,
    to_char(c.fecha_hora_visita, 'YYYY-MM-DD"T"HH24:MI') AS visita,
    c.monto::float8 AS monto, c.cantidad_beneficiarios AS beneficiarios,
    estado_credencial(c.estado, c.fecha_hora_visita) AS estado, c.id_validador AS validador,
    to_char(c.fecha_hora_canje, 'YYYY-MM-DD"T"HH24:MI:SS') AS canje
  FROM credencial c JOIN visitante v ON v.documento_ref = c.nro_documento
  LEFT JOIN experiencia e USING (id_experiencia)`;

function credencialDto({ hito, ...fila }: CredencialFila): Credencial {
  return { ...fila, hito: JSON.stringify(hito) };
}

export async function listarCredenciales(filtros = new URLSearchParams()) {
  const estado = filtros.get("estado");
  const experiencia = filtros.get("experiencia");
  const estadoValidado = estado ? requiredEnum(estado, "estado", ESTADOS_CREDENCIAL) : null;
  if (experiencia && experiencia !== "directa" &&
      (!/^[1-9]\d*$/.test(experiencia) || Number(experiencia) > 2147483647)) {
    throw new ValidationError("experiencia", "Selecciona una experiencia válida.");
  }
  const id = experiencia && experiencia !== "directa" ? Number(experiencia) : null;
  const { rows } = await db.query<CredencialFila>(`${seleccionarCredencial}
    WHERE ($1::text IS NULL OR estado_credencial(c.estado,c.fecha_hora_visita) = $1)
      AND (NOT $2::boolean OR c.id_experiencia IS NULL)
      AND ($3::integer IS NULL OR c.id_experiencia = $3)
    ORDER BY c.fecha_hora_visita DESC, c.codigo`, [estadoValidado, experiencia === "directa", id]);
  return rows.map(credencialDto);
}

export async function getCredencial(codigo: string, executor: Queryable = db) {
  const { rows } = await executor.query<CredencialFila>(`${seleccionarCredencial} WHERE c.codigo = $1`, [codigo]);
  return rows[0] ? credencialDto(rows[0]) : null;
}

export async function guardarCredencial(body: Record<string, unknown>, anterior?: string) {
  const codigo = codigoCredencial(body.codigo);
  if (anterior && codigo !== anterior) throw new ValidationError("codigo", "El código de la credencial es permanente.");
  const visitante = requiredString(body.visitante, "visitante", 32);
  const hito = claveHitoRuta(requiredString(body.hito, "hito", 1800));
  const experiencia = body.experiencia == null ? null : idExperiencia(body.experiencia);
  const visita = requiredString(body.visita, "visita", 16);
  if (!/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(visita)) {
    throw new ValidationError("visita", "Selecciona la fecha y hora de visita.");
  }
  fecha(visita.slice(0, 10), "visita");
  const monto = numero(body.monto, "monto", 0, MONTO_MAX);
  const beneficiarios = numero(body.beneficiarios, "beneficiarios", 1, 2147483647, true);
  const params = [codigo, visitante, ...hito, experiencia, visita, monto, beneficiarios];

  const claveFirma = anterior ? null : claveFirmaCredencial();
  return withTransaction(async (tx) => {
    let token: string | undefined;
    const { rows: [calendario] } = await tx.query<{ vigente: boolean }>(
      `SELECT $1::timestamp::date >= ${hoy} AS vigente`, [visita],
    );
    if (!calendario.vigente) throw new ValidationError("visita", "La visita no puede programarse para un día anterior.");

    if (claveFirma) {
      const { rows: [emision] } = await tx.query<{ id_emision: string }>(`INSERT INTO credencial (codigo, nro_documento, nombre_hito, nombre_parroquia,
        nombre_municipio, nombre_estado, id_experiencia, fecha_hora_visita, monto, cantidad_beneficiarios)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id_emision`, params);
      token = firmarCredencial(codigo, emision.id_emision, claveFirma);
    } else {
      const { rows } = await tx.query(`UPDATE credencial SET (nro_documento, nombre_hito, nombre_parroquia,
        nombre_municipio, nombre_estado, id_experiencia, fecha_hora_visita, monto, cantidad_beneficiarios) =
        ($2, $3, $4, $5, $6, $7, $8, $9, $10)
        WHERE codigo = $1 AND estado_credencial(estado, fecha_hora_visita) = 'Emitido' RETURNING codigo`, params);
      if (!rows.length) {
        if (!(await getCredencial(codigo, tx))) return null;
        throw new ValidationError("estado", "Solo se pueden editar credenciales emitidas y vigentes.");
      }
    }
    const data = await getCredencial(codigo, tx);
    return data ? { data, token } : null;
  });
}

export async function actuarCredencial(codigo: string, body: Record<string, unknown>) {
  const accion = requiredEnum(body.accion, "accion", ["canjear", "cancelar"] as const);
  const validador = accion === "canjear" ? requiredString(body.validador, "validador", 20) : null;
  return withTransaction(async (tx) => {
    if (!(await getCredencial(codigo, tx))) return null;
    if (validador) {
      await tx.query("CALL canjear_credencial($1, $2)", [codigo, validador]);
    } else {
      const { rows } = await tx.query(`UPDATE credencial SET estado = 'Cancelado'
        WHERE codigo = $1 AND estado_credencial(estado, fecha_hora_visita) = 'Emitido' RETURNING codigo`, [codigo]);
      if (!rows.length) throw new ValidationError("estado", "Solo se pueden cancelar credenciales emitidas y vigentes.");
    }
    return getCredencial(codigo, tx);
  });
}

export async function borrarCredencial(codigo: string) {
  const { rows } = await db.query("DELETE FROM credencial WHERE codigo = $1 RETURNING codigo", [codigo]);
  return rows.length > 0;
}

export async function catalogosComerciales(): Promise<CatalogosComerciales> {
  const [rutas, hitos, guias, comercios, visitantes, validadores, calendario] = await Promise.all([
    listRutas(),
    db.query<{ clave: string[]; nombre: string }>(`
      SELECT json_build_array(nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado) AS clave,
             concat_ws(' · ', nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado) AS nombre
      FROM hito WHERE estado_operativo <> 'cerrado permanentemente' ORDER BY nombre`),
    db.query<OpcionRuta>(`SELECT id_guia AS id, concat_ws(' · ', zona_asignada, licencia) AS nombre FROM guia ORDER BY nombre`),
    db.query<OpcionRuta>("SELECT rif AS id, razon_social AS nombre FROM comercio ORDER BY razon_social"),
    db.query<OpcionRuta>(`SELECT documento_ref AS id, concat_ws(' · ', concat_ws(' ', nombres, apellidos), nro_documento) AS nombre
      FROM visitante ORDER BY apellidos, nombres, documento_ref`),
    db.query<OpcionRuta>(`
      SELECT v.id_validador AS id, coalesce(c.razon_social, concat_ws(' · ', g.zona_asignada, g.licencia)) AS nombre
      FROM validador v LEFT JOIN comercio c ON c.rif = v.rif_comercio LEFT JOIN guia g ON g.id_guia = v.id_guia
      ORDER BY nombre`),
    db.query<{ hoy: string }>(`SELECT ${hoy}::text AS hoy`),
  ]);
  return {
    rutas: rutas.map(({ id, nombre, municipio, estado, guias, itinerario }) => ({
      id, nombre: `${nombre} · ${municipio}, ${estado}`, guias,
      hitos: [...new Set(itinerario.filter((punto) => punto.clase === "Hito").map(({ id }) => id))],
    })),
    hitos: hitos.rows.map(({ clave, nombre }) => ({ id: JSON.stringify(clave), nombre })),
    guias: guias.rows,
    comercios: comercios.rows,
    visitantes: visitantes.rows,
    validadores: validadores.rows,
    hoy: calendario.rows[0].hoy,
  };
}
