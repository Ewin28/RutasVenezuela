import { db, withTransaction } from "@/lib/db";
import { ESTADOS_INCIDENCIA, SEVERIDADES, type Actividad, type CatalogosSeguimiento, type DestinoEvaluable, type Evaluacion, type Incidencia } from "@/lib/seguimiento";
import { claveHitoRuta, claveRuta } from "@/server/rutas";
import type { Queryable } from "@/server/queryable";
import { requiredEnum, requiredString, ValidationError } from "@/server/validation";

const ahora = "(clock_timestamp() AT TIME ZONE 'America/Caracas')";
const fechaSql = 'YYYY-MM-DD"T"HH24:MI:SS';
const sinHito = [null, null, null, null] as const;
const sinRuta = [null, null, null] as const;

export function momento(valor: unknown, campo: string) {
  const texto = requiredString(valor, campo, 19);
  const normalizado = texto.length === 16 ? texto + ":00" : texto;
  const parsed = new Date(normalizado + "Z");
  if (!/^[1-9]\d{3}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(normalizado) ||
      Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 19) !== normalizado) {
    throw new ValidationError(campo, "Ingresa una fecha y hora válidas.");
  }
  return normalizado;
}

export function idRegistro(valor: string) {
  const numero = Number(valor);
  if (!/^[1-9]\d*$/.test(valor) || numero > 2147483647) {
    throw new ValidationError("id", "El identificador no es válido.");
  }
  return numero;
}

async function antesDeAhora(fecha: string, campo: string, tx: Queryable = db) {
  const { rows } = await tx.query<{ valido: boolean }>(`SELECT $1::timestamp <= ${ahora} AS valido`, [fecha]);
  if (!rows[0].valido) throw new ValidationError(campo, "La fecha no puede estar en el futuro.");
}

type IncidenciaFila = Omit<Incidencia, "objetivo"> & { objetivo: string | string[] };
const seleccionarIncidencias = `
  SELECT i.nro_reporte AS id, i.id_usuario_reporta AS reportante, i.narrativa, i.severidad, i.estado,
    CASE WHEN i.codigo_via IS NULL THEN 'Hito' ELSE 'Vía' END AS clase,
    CASE WHEN i.codigo_via IS NULL THEN json_build_array(i.nombre_hito,i.nombre_parroquia,i.nombre_municipio,i.nombre_estado)
      ELSE to_json(i.codigo_via) END AS objetivo,
    coalesce(i.nombre_hito, v.nombre) AS elemento,
    i.estado = 'Activa' AND incidencia_en_plazo(i.fecha_estimada_resolucion, i.fecha_prorroga) AS activa,
    to_char(i.fecha_hora_deteccion, '${fechaSql}') AS detectada,
    to_char(i.fecha_estimada_resolucion, '${fechaSql}') AS estimada,
    to_char(i.fecha_prorroga, '${fechaSql}') AS prorroga, i.justificacion,
    i.rif_institucion_confirma AS confirma, to_char(i.fecha_hora_confirmacion, '${fechaSql}') AS "fechaConfirmacion",
    i.rif_institucion_cierra AS cierra, to_char(i.fecha_hora_cierre, '${fechaSql}') AS "fechaCierre"
  FROM incidencia i LEFT JOIN via v ON v.codigo = i.codigo_via`;

function incidenciaDto(fila: IncidenciaFila): Incidencia {
  return { ...fila, objetivo: typeof fila.objetivo === "string" ? fila.objetivo : JSON.stringify(fila.objetivo) };
}

export async function listarIncidencias(filtros = new URLSearchParams()) {
  const estado = filtros.get("estado");
  const severidad = filtros.get("severidad");
  const estadoValidado = estado
    ? requiredEnum(estado, "estado", [...ESTADOS_INCIDENCIA, "Fuera de plazo"] as const) : null;
  const severidadValidada = severidad ? requiredEnum(severidad, "severidad", SEVERIDADES) : null;
  const { rows } = await db.query<IncidenciaFila>(`
    SELECT * FROM (${seleccionarIncidencias}) AS listado
    WHERE ($1::text IS NULL OR CASE WHEN estado = 'Activa' AND NOT activa
      THEN 'Fuera de plazo' ELSE estado END = $1)
      AND ($2::text IS NULL OR severidad = $2)
    ORDER BY id DESC`, [estadoValidado, severidadValidada]);
  return rows.map(incidenciaDto);
}

export async function getIncidencia(id: number, tx: Queryable = db) {
  const { rows } = await tx.query<IncidenciaFila>(`${seleccionarIncidencias} WHERE i.nro_reporte = $1`, [id]);
  return rows[0] ? incidenciaDto(rows[0]) : null;
}

export async function crearIncidencia(body: Record<string, unknown>) {
  const reportante = requiredString(body.reportante, "reportante", 30);
  const clase = requiredEnum(body.clase, "clase", ["Hito", "Vía"] as const);
  const hito = clase === "Hito" ? claveHitoRuta(body.objetivo) : sinHito;
  const via = clase === "Vía" ? requiredString(body.objetivo, "via", 20) : null;
  const narrativa = requiredString(body.narrativa, "narrativa", 4000);
  const severidad = requiredEnum(body.severidad, "severidad", SEVERIDADES);
  const detectada = momento(body.detectada, "detectada");
  const estimada = momento(body.estimada, "estimada");
  await antesDeAhora(detectada, "detectada");
  return withTransaction(async (tx) => {
    const { rows } = await tx.query<{ id: number }>(`INSERT INTO incidencia
      (id_usuario_reporta, nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado,
       codigo_via, narrativa, severidad, fecha_hora_deteccion, fecha_estimada_resolucion)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING nro_reporte AS id`,
    [reportante, ...hito, via, narrativa, severidad, detectada, estimada]);
    return getIncidencia(rows[0].id, tx);
  });
}

export async function editarIncidencia(id: number, body: Record<string, unknown>) {
  const narrativa = requiredString(body.narrativa, "narrativa", 4000);
  return withTransaction(async (tx) => {
    const { rows } = await tx.query(`UPDATE incidencia SET narrativa = $2
      WHERE nro_reporte = $1 AND estado <> 'Resuelta' RETURNING nro_reporte`, [id, narrativa]);
    if (rows.length) return getIncidencia(id, tx);
    if (await getIncidencia(id, tx)) throw new ValidationError("estado", "Una incidencia resuelta ya no se puede editar.");
    return null;
  });
}

export async function actuarIncidencia(id: number, body: Record<string, unknown>) {
  const accion = requiredEnum(body.accion, "accion", ["confirmar", "prorrogar", "cerrar"] as const);
  const institucion = requiredString(body.institucion, "institucion", 20);
  const severidad = accion === "confirmar" ? requiredEnum(body.severidad, "severidad", SEVERIDADES) : null;
  const prorroga = accion === "prorrogar" ? momento(body.prorroga, "prorroga") : null;
  const justificacion = accion === "prorrogar" ? requiredString(body.justificacion, "justificacion", 4000) : null;
  return withTransaction(async (tx) => {
    if (!(await getIncidencia(id, tx))) return null;
    await tx.query("CALL gestionar_incidencia($1,$2,$3,$4,$5,$6)",
      [id, accion, institucion, severidad, prorroga, justificacion]);
    return getIncidencia(id, tx);
  });
}

export async function borrarIncidencia(id: number) {
  const { rows } = await db.query("DELETE FROM incidencia WHERE nro_reporte = $1 RETURNING nro_reporte", [id]);
  return rows.length > 0;
}

type EvaluacionFila = Omit<Evaluacion, "objetivo"> & { objetivo: string[] };
const seleccionarEvaluaciones = `
  SELECT e.codigo AS id, e.nro_documento AS visitante, concat_ws(' ',v.nombres,v.apellidos) AS "nombreVisitante",
    CASE WHEN e.nombre_ruta IS NULL THEN 'Hito' ELSE 'Ruta' END AS clase,
    CASE WHEN e.nombre_ruta IS NULL THEN json_build_array(e.nombre_hito,e.nombre_parroquia,e.nombre_municipio,e.nombre_estado)
      ELSE json_build_array(e.nombre_ruta,e.municipio_ruta,e.estado_ruta) END AS objetivo,
    coalesce(e.nombre_hito,e.nombre_ruta) AS elemento, e.calificacion, e.indice_seguridad AS seguridad,
    to_char(e.fecha_emision, '${fechaSql}') AS emitida, e.opinion, e.verificado
  FROM evaluacion e JOIN visitante v ON v.documento_ref = e.nro_documento`;

function evaluacionDto(fila: EvaluacionFila): Evaluacion {
  return { ...fila, objetivo: JSON.stringify(fila.objetivo) };
}

export async function listarEvaluaciones(filtros = new URLSearchParams()) {
  const clase = filtros.get("clase");
  const claseValidada = clase ? requiredEnum(clase, "clase", ["Hito", "Ruta"] as const) : null;
  const { rows } = await db.query<EvaluacionFila>(`
    SELECT * FROM (${seleccionarEvaluaciones}) AS listado
    WHERE ($1::text IS NULL OR clase = $1) ORDER BY id DESC`, [claseValidada]);
  return rows.map(evaluacionDto);
}

export async function listarEvaluacionesDeVisitante(documento: string) {
  const { rows } = await db.query<EvaluacionFila>(
    `${seleccionarEvaluaciones} WHERE e.nro_documento = $1 ORDER BY e.codigo DESC`, [documento],
  );
  return rows.map(evaluacionDto);
}

export async function destinosEvaluables(documento: string) {
  const { rows } = await db.query<DestinoEvaluable>(`
    SELECT 'Ruta' AS clase, json_build_array(r.nombre_ruta, r.municipio_ruta, r.estado_ruta)::text AS id,
      r.nombre_ruta AS nombre
    FROM ruta r
    WHERE evaluacion_tiene_evidencia(
      ROW(0, $1, NULL, NULL, NULL, NULL, r.nombre_ruta, r.municipio_ruta, r.estado_ruta,
          5, 5, CURRENT_TIMESTAMP, 'x', true)::evaluacion)
    UNION ALL
    SELECT 'Hito', json_build_array(h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado)::text,
      h.nombre_hito
    FROM hito h
    WHERE evaluacion_tiene_evidencia(
      ROW(0, $1, h.nombre_hito, h.nombre_parroquia, h.nombre_municipio, h.nombre_estado,
          NULL, NULL, NULL, 5, 5, CURRENT_TIMESTAMP, 'x', true)::evaluacion)
    ORDER BY clase, nombre`, [documento]);
  return rows;
}

export async function getEvaluacion(id: number, tx: Queryable = db) {
  const { rows } = await tx.query<EvaluacionFila>(`${seleccionarEvaluaciones} WHERE e.codigo = $1`, [id]);
  return rows[0] ? evaluacionDto(rows[0]) : null;
}

function puntaje(valor: unknown, campo: string) {
  if (typeof valor !== "number" || !Number.isInteger(valor) || valor < 1 || valor > 5) {
    throw new ValidationError(campo, "Selecciona un valor entre 1 y 5.");
  }
  return valor;
}

function contenidoEvaluacion(body: Record<string, unknown>) {
  return [puntaje(body.calificacion, "calificacion"), puntaje(body.seguridad, "seguridad"),
    requiredString(body.opinion, "opinion", 4000)];
}

export async function crearEvaluacion(body: Record<string, unknown>) {
  const visitante = requiredString(body.visitante, "visitante", 32);
  const clase = requiredEnum(body.clase, "clase", ["Ruta", "Hito"] as const);
  const ruta = clase === "Ruta" ? claveRuta(requiredString(body.objetivo, "ruta", 1800)) : sinRuta;
  const hito = clase === "Hito" ? claveHitoRuta(body.objetivo) : sinHito;
  return withTransaction(async (tx) => {
    const { rows } = await tx.query<{ id: number }>(`INSERT INTO evaluacion
      (nro_documento,nombre_ruta,municipio_ruta,estado_ruta,nombre_hito,nombre_parroquia,nombre_municipio,nombre_estado,
       calificacion,indice_seguridad,opinion)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING codigo AS id`,
    [visitante, ...ruta, ...hito, ...contenidoEvaluacion(body)]);
    return getEvaluacion(rows[0].id, tx);
  });
}

const PLAZO_EDICION_EVALUACION_DIAS = 7;

export async function editarEvaluacion(id: number, documentoEmisor: string, body: Record<string, unknown>) {
  return withTransaction(async (tx) => {
    const { rows: previas } = await tx.query<{
      nro_documento: string;
      vigente: boolean;
    }>(`SELECT nro_documento,
        clock_timestamp() <= (fecha_emision AT TIME ZONE 'America/Caracas') + make_interval(hours => $2) AS vigente
      FROM evaluacion WHERE codigo = $1 FOR UPDATE`, [id, PLAZO_EDICION_EVALUACION_DIAS * 24]);
    const previa = previas[0];
    if (!previa) return null;
    if (previa.nro_documento !== documentoEmisor) return "emisor_incorrecto";
    if (!previa.vigente) {
      throw new ValidationError(
        "plazo",
        `El plazo para editar la evaluación venció (${PLAZO_EDICION_EVALUACION_DIAS} días desde la emisión).`,
      );
    }

    const { rows } = await tx.query(`UPDATE evaluacion SET (calificacion,indice_seguridad,opinion) = ($2,$3,$4)
      WHERE codigo = $1 RETURNING codigo`, [id, ...contenidoEvaluacion(body)]);
    return rows.length ? getEvaluacion(id, tx) : null;
  });
}

export async function borrarEvaluacion(id: number) {
  const { rows } = await db.query("DELETE FROM evaluacion WHERE codigo = $1 RETURNING codigo", [id]);
  return rows.length > 0;
}

type ActividadFila = Omit<Actividad, "objetivo"> & { objetivo: string[] };

const seleccionarActividad = `
  SELECT 'Recorrido' AS clase, r.nro_documento AS visitante, concat_ws(' ',v.nombres,v.apellidos) AS "nombreVisitante",
    json_build_array(r.nombre_ruta,r.municipio_ruta,r.estado_ruta) AS objetivo, r.nombre_ruta AS elemento,
    to_char(r.fecha_hora,'${fechaSql}') AS momento, to_char(r.fecha_completado,'${fechaSql}') AS completado
  FROM recorrido r JOIN visitante v ON v.documento_ref = r.nro_documento WHERE r.minutos_verificacion IS NULL
  UNION ALL
  SELECT 'Visita', p.nro_documento, concat_ws(' ',v.nombres,v.apellidos),
    json_build_array(p.nombre_hito,p.nombre_parroquia,p.nombre_municipio,p.nombre_estado), p.nombre_hito,
    to_char(p.fecha_hora,'${fechaSql}'), NULL
  FROM visita p JOIN visitante v ON v.documento_ref = p.nro_documento`;

export async function listarActividad() {
  const { rows } = await db.query<ActividadFila>(`${seleccionarActividad} ORDER BY momento DESC, visitante, clase, elemento`);
  return rows.map((row): Actividad => ({ ...row, objetivo: JSON.stringify(row.objetivo) }));
}

function claveActividad(body: Record<string, unknown>) {
  const visitante = requiredString(body.visitante, "visitante", 32);
  const clase = requiredEnum(body.clase, "clase", ["Recorrido", "Visita"] as const);
  const objetivo = clase === "Recorrido"
    ? claveRuta(requiredString(body.objetivo, "ruta", 1800)) : claveHitoRuta(body.objetivo);
  return { visitante, clase, objetivo };
}

export async function registrarActividad(body: Record<string, unknown>) {
  const { visitante, clase, objetivo } = claveActividad(body);
  const fecha = body.momento ? momento(body.momento, "momento") : null;
  if (fecha) await antesDeAhora(fecha, "momento");
  const valores = [visitante, fecha, ...objetivo];
  const tiempo = `coalesce($2::timestamp, date_trunc('second', ${ahora}))`;
  if (clase === "Recorrido") {
    await db.query(`INSERT INTO recorrido (nro_documento,fecha_hora,nombre_ruta,municipio_ruta,estado_ruta)
      VALUES ($1,${tiempo},$3,$4,$5)`, valores);
  } else {
    await db.query(`INSERT INTO visita (nro_documento,fecha_hora,nombre_hito,nombre_parroquia,nombre_municipio,nombre_estado)
      VALUES ($1,${tiempo},$3,$4,$5,$6)`, valores);
  }
}

export async function completarActividad(body: Record<string, unknown>) {
  await db.query("CALL completar_recorrido($1,$2)",
    [requiredString(body.visitante, "visitante", 32), momento(body.momento, "momento")]);
}

export async function borrarActividad(body: Record<string, unknown>) {
  const { visitante, clase, objetivo } = claveActividad(body);
  const fecha = momento(body.momento, "momento");
  const { rows } = clase === "Recorrido"
    ? await db.query("DELETE FROM recorrido WHERE (nro_documento,fecha_hora) = ($1,$2) AND minutos_verificacion IS NULL RETURNING nro_documento", [visitante, fecha])
    : await db.query(`DELETE FROM visita WHERE (nro_documento,fecha_hora,nombre_hito,nombre_parroquia,nombre_municipio,nombre_estado)
      = ($1,$2,$3,$4,$5,$6) RETURNING nro_documento`, [visitante, fecha, ...objetivo]);
  return rows.length > 0;
}

export async function catalogosSeguimiento(): Promise<CatalogosSeguimiento> {
  const [reportantes, instituciones, visitantes, hitos, vias, rutas, reloj] = await Promise.all([
    db.query<CatalogosSeguimiento["reportantes"][number]>(`
      SELECT u.id_usuario AS id, CASE u.tipo
        WHEN 'VISITANTE' THEN concat_ws(' ',v.nombres,v.apellidos) || ' · Visitante'
        WHEN 'GUIA' THEN g.licencia || ' · Guía'
        ELSE i.denominacion || ' · Institución' END AS nombre
      FROM usuario u LEFT JOIN visitante v ON v.documento_ref = u.nro_documento
      LEFT JOIN guia g USING (id_guia) LEFT JOIN institucion i ON i.rif = u.rif_institucion
      WHERE u.tipo IN ('VISITANTE','GUIA','INSTITUCION') ORDER BY nombre`),
    db.query<CatalogosSeguimiento["instituciones"][number]>("SELECT rif AS id, denominacion AS nombre FROM institucion ORDER BY nombre"),
    db.query<CatalogosSeguimiento["visitantes"][number]>("SELECT documento_ref AS id, concat_ws(' ',nombres,apellidos) AS nombre FROM visitante ORDER BY nombre"),
    db.query<{ clave: string[]; nombre: string }>(`
      SELECT json_build_array(nombre_hito,nombre_parroquia,nombre_municipio,nombre_estado) AS clave,
        concat_ws(' · ',nombre_hito,nombre_parroquia,nombre_municipio,nombre_estado) AS nombre FROM hito ORDER BY nombre`),
    db.query<CatalogosSeguimiento["vias"][number]>("SELECT codigo AS id, nombre FROM via ORDER BY nombre"),
    db.query<{ clave: string[]; nombre: string }>(`
      SELECT json_build_array(nombre_ruta,municipio_ruta,estado_ruta) AS clave,
        concat_ws(' · ',nombre_ruta,municipio_ruta,estado_ruta) AS nombre FROM ruta ORDER BY nombre`),
    db.query<{ ahora: string }>(`SELECT to_char(${ahora},'${fechaSql}') AS ahora`),
  ]);
  return {
    reportantes: reportantes.rows, instituciones: instituciones.rows, visitantes: visitantes.rows,
    hitos: hitos.rows.map(({ clave, nombre }) => ({ id: JSON.stringify(clave), nombre })),
    vias: vias.rows, rutas: rutas.rows.map(({ clave, nombre }) => ({ id: JSON.stringify(clave), nombre })),
    ahora: reloj.rows[0].ahora,
  };
}
