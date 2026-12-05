import { db } from "@/lib/db";
import type { EventoVisitante, RecorridoGuiado } from "@/lib/recorridos";
import { claveRuta } from "@/server/rutas";
import { momento } from "@/server/seguimiento";
import { comprobarCredencialRegistrada } from "@/server/verificador-credencial";
import { requiredEnum, requiredNumberInRange, requiredString, ValidationError } from "@/server/validation";

const fechaSql = 'YYYY-MM-DD"T"HH24:MI:SS';

export async function listarRecorridosGuiados(documento: unknown) {
  const visitante = requiredString(documento, "visitante", 32);
  const { rows } = await db.query<RecorridoGuiado>(`
    SELECT r.nro_documento AS visitante,
      concat_ws(' · ',r.nombre_ruta,r.municipio_ruta,r.estado_ruta) AS ruta,
      to_char(r.fecha_hora,'${fechaSql}') AS inicio,
      to_char(r.fecha_completado,'${fechaSql}') AS cierre, r.minutos_verificacion AS minutos,
      to_char(r.fecha_hora + make_interval(mins => r.minutos_verificacion),'${fechaSql}') AS "cierreDesde",
      (SELECT json_agg(json_build_object('orden', h.orden, 'hito', h.nombre_hito,
        'marcado', to_char(h.marcado_en,'${fechaSql}'), 'operador', h.marcado_por) ORDER BY h.orden)
        FROM recorrido_hito h WHERE (h.nro_documento,h.inicio) = (r.nro_documento,r.fecha_hora)) AS hitos
    FROM recorrido r WHERE r.nro_documento = $1 AND r.minutos_verificacion IS NOT NULL
    ORDER BY r.fecha_hora DESC`, [visitante]);
  return rows;
}

export async function actualizarRecorridoGuiado(body: Record<string, unknown>) {
  const accion = requiredEnum(body.accion, "accion", ["iniciar", "marcar", "cerrar"] as const);
  const visitante = requiredString(body.visitante, "visitante", 32);
  if (accion === "iniciar") {
    const clave = claveRuta(requiredString(body.ruta, "ruta", 1800));
    const operador = requiredString(body.operador, "operador", 30);
    const { rows: [fila] } = await db.query<{ inicio: string }>(
      `SELECT to_char(iniciar_recorrido_guiado($1,$2,$3,$4,$5),'${fechaSql}') AS inicio`,
      [visitante, ...clave, operador],
    );
    return fila.inicio;
  }

  const inicio = momento(body.inicio, "inicio");
  if (accion === "marcar") {
    const orden = requiredNumberInRange(body.orden, "orden", 1, 2147483647);
    if (!Number.isInteger(orden)) throw new ValidationError("orden", "El orden debe ser entero.");
    const operador = requiredString(body.operador, "operador", 30);
    await db.query("CALL marcar_hito_recorrido($1,$2,$3,$4)", [visitante, inicio, orden, operador]);
  } else {
    const pase = await comprobarCredencialRegistrada(body.token);
    if (!pase.codigo || !pase.emision || !["Emitido", "Canjeado"].includes(pase.estado)) {
      throw new ValidationError("token", "Presentá una credencial firmada vigente para cerrar el recorrido.");
    }
    await db.query("CALL cerrar_recorrido_guiado($1,$2,$3,$4)", [visitante, inicio, pase.codigo, pase.emision]);
  }
  return inicio;
}

export async function historialVisitante(token: unknown) {
  const pase = await comprobarCredencialRegistrada(token);
  if (!pase.codigo || !pase.emision || !["Emitido", "Canjeado", "Vencido"].includes(pase.estado)) {
    throw new ValidationError("token", "Presentá una credencial firmada del visitante para consultar su historial.");
  }

  const { rows: [fila] } = await db.query<{ visitante: string; eventos: EventoVisitante[] }>(`
    WITH titular AS (
      SELECT c.nro_documento, concat_ws(' ',v.nombres,v.apellidos) AS visitante
      FROM credencial c JOIN visitante v ON v.documento_ref = c.nro_documento
      WHERE c.codigo = $1 AND c.id_emision = $2 AND c.estado <> 'Cancelado'
    ), eventos AS (
      SELECT concat('visita-', json_build_array(v.nombre_hito,v.nombre_parroquia,v.nombre_municipio,
        v.nombre_estado,v.fecha_hora)) AS id, v.fecha_hora AS fecha, 'Visita' AS tipo,
        v.nombre_hito::text AS lugar, NULL::text AS detalle
      FROM visita v JOIN titular USING (nro_documento)
      UNION ALL
      SELECT concat('inicio-', r.fecha_hora), r.fecha_hora, 'Inicio de recorrido', r.nombre_ruta, NULL
      FROM recorrido r JOIN titular USING (nro_documento)
      UNION ALL
      SELECT concat('hito-', h.inicio,'-',h.orden), h.marcado_en, 'Hito registrado', h.nombre_hito, r.nombre_ruta
      FROM recorrido_hito h JOIN titular USING (nro_documento)
      JOIN recorrido r ON (r.nro_documento,r.fecha_hora) = (h.nro_documento,h.inicio)
      WHERE h.marcado_en IS NOT NULL
      UNION ALL
      SELECT concat('cierre-', r.fecha_hora), r.fecha_completado, 'Recorrido cerrado', r.nombre_ruta,
        CASE WHEN r.emision_cierre IS NOT NULL THEN 'Verificado con credencial' END
      FROM recorrido r JOIN titular USING (nro_documento)
      WHERE r.fecha_completado IS NOT NULL
      UNION ALL
      SELECT concat('evaluacion-',e.codigo), e.fecha_emision, 'Evaluación',
        coalesce(e.nombre_hito,e.nombre_ruta), concat(e.calificacion,'/5 · ',e.opinion)
      FROM evaluacion e JOIN titular USING (nro_documento)
    )
    SELECT titular.visitante, coalesce((SELECT json_agg(json_build_object(
      'id', id, 'fecha', to_char(fecha,'${fechaSql}'), 'tipo', tipo, 'lugar', lugar, 'detalle', detalle)
      ORDER BY fecha DESC,id) FROM eventos),'[]'::json) AS eventos FROM titular`, [pase.codigo, pase.emision]);
  if (!fila) throw new ValidationError("token", "No se pudo confirmar el titular de la credencial.");
  return fila;
}
