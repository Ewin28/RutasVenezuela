import { db, withTransaction } from "@/lib/db";
import {
  DIFICULTADES, MODOS_RUTA, TIPOS_RUTA,
  type CatalogosRuta, type OpcionRuta, type Ruta, type RutaDatos,
} from "@/lib/rutas";
import { getCatalogos } from "@/server/catalogos";
import type { Queryable } from "@/server/queryable";
import { optionalStringArray, requiredEnum, requiredString, ValidationError } from "@/server/validation";

type ClaveRuta = [nombre: string, municipio: string, estado: string];
type ClaveHito = [nombre: string, parroquia: string, municipio: string, estado: string];
type Destino = { hito: ClaveHito } | { parada: string };

function partesDeClave(valor: unknown, campo: string, limites: number[]) {
  let partes: unknown;
  try {
    partes = JSON.parse(requiredString(valor, campo, 1800));
  } catch {
    throw new ValidationError(campo, "La clave tiene un formato inválido.");
  }
  if (!Array.isArray(partes) || partes.length !== limites.length) {
    throw new ValidationError(campo, "La clave tiene un formato inválido.");
  }
  return limites.map((limite, i) => requiredString(partes[i], campo, limite));
}

export function claveRuta(valor: string): ClaveRuta {
  const [nombre, municipio, estado] = partesDeClave(valor, "ruta", [80, 60, 60]);
  return [nombre, municipio, estado];
}

export function claveHitoRuta(valor: unknown): ClaveHito {
  const [hito, parroquia, municipio, estado] =
    partesDeClave(valor, "hito", [80, 60, 60, 60]);
  return [hito, parroquia, municipio, estado];
}

function parsearItinerario(valor: unknown): Destino[] {
  if (!Array.isArray(valor) || valor.length < 2) {
    throw new ValidationError("itinerario", "Agrega al menos dos puntos al itinerario.");
  }
  return valor.map((punto: unknown, i): Destino => {
    const campo = `itinerario[${i}]`;
    if (!punto || typeof punto !== "object" || !("clase" in punto) || !("id" in punto)) {
      throw new ValidationError(campo, "Selecciona un hito o una parada.");
    }
    const clase = requiredEnum(punto.clase, campo, ["Hito", "Parada"] as const);
    if (clase === "Parada") return { parada: requiredString(punto.id, campo, 30) };
    const [hito, parroquia, municipioHito, estadoHito] =
      partesDeClave(punto.id, campo, [80, 60, 60, 60]);
    return { hito: [hito, parroquia, municipioHito, estadoHito] };
  });
}

function validarRuta(body: Record<string, unknown>) {
  const nombre = requiredString(body.nombre, "nombre", 80);
  const municipio = requiredString(body.municipio, "municipio", 60);
  const estado = requiredString(body.estado, "estado", 60);
  const tipo = requiredEnum(body.tipo, "tipo", TIPOS_RUTA);
  const dificultad = requiredEnum(body.dificultad, "dificultad", DIFICULTADES);
  const mejorHorario = requiredString(body.mejorHorario, "mejorHorario", 5);
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(mejorHorario)) {
    throw new ValidationError("mejorHorario", "El horario debe tener el formato HH:mm.");
  }

  const duracionMin = body.duracionMin;
  if (typeof duracionMin !== "number" || !Number.isInteger(duracionMin) ||
      duracionMin < 1 || duracionMin > 2147483647) {
    throw new ValidationError("duracionMin", "La duración debe ser un número entero de minutos mayor que cero.");
  }
  const creador = tipo === "Dinámica" ? requiredString(body.creador, "creador", 32) : null;
  const categorias = optionalStringArray(body.categorias, "categorias", 40) ?? [];
  const guias = optionalStringArray(body.guias, "guias", 20) ?? [];
  const vias = optionalStringArray(body.vias, "vias", 20) ?? [];
  const preferencias = (optionalStringArray(body.preferencias, "preferencias", 30) ?? [])
    .map((modo) => requiredEnum(modo, "preferencias", MODOS_RUTA));

  const itinerario = parsearItinerario(body.itinerario);

  const clave: ClaveRuta = [nombre, municipio, estado];
  return { clave, tipo, duracionMin, mejorHorario, dificultad, creador, categorias, guias, vias, preferencias, itinerario };
}

type PuntoFila = { hito: ClaveHito | null; parada: string | null; nombre: string };
type RutaFila = Omit<RutaDatos, "itinerario"> & { itinerario: PuntoFila[] };

const camposClave = "(nombre_ruta, municipio_ruta, estado_ruta)";
const claveDeRuta = "(r.nombre_ruta, r.municipio_ruta, r.estado_ruta)";
const valoresClave = "($1, $2, $3)";

const seleccionarRutas = `
  SELECT r.nombre_ruta AS nombre, r.municipio_ruta AS municipio, r.estado_ruta AS estado,
         r.tipo, r.duracion_estimada AS "duracionMin",
         to_char(r.mejor_horario_inicio, 'HH24:MI') AS "mejorHorario",
         r.nivel_dificultad AS dificultad, coalesce(r.nro_documento, '') AS creador,
         ARRAY(SELECT nombre_categoria FROM ruta_categoria WHERE ${camposClave} = ${claveDeRuta}
               ORDER BY nombre_categoria) AS categorias,
         ARRAY(SELECT codigo_via FROM ruta_via WHERE ${camposClave} = ${claveDeRuta}
               ORDER BY codigo_via) AS vias,
         ARRAY(SELECT id_guia FROM ruta_guia WHERE ${camposClave} = ${claveDeRuta}
               ORDER BY id_guia) AS guias,
         ARRAY(SELECT modo FROM dinamica_preferencia_transporte WHERE ${camposClave} = ${claveDeRuta}
               ORDER BY modo) AS preferencias,
         coalesce((
           SELECT json_agg(json_build_object(
             'hito', CASE WHEN p.nombre_hito IS NOT NULL THEN
               json_build_array(p.nombre_hito, p.nombre_parroquia, p.nombre_municipio, p.nombre_estado) END,
             'parada', p.codigo_oficial,
             'nombre', coalesce(p.nombre_hito, s.nombre)
           ) ORDER BY p.orden)
           FROM ruta_punto p LEFT JOIN parada s USING (codigo_oficial)
           WHERE (p.nombre_ruta, p.municipio_ruta, p.estado_ruta) = ${claveDeRuta}
         ), '[]'::json) AS itinerario
  FROM ruta r`;

function prepararRuta({ itinerario, ...fila }: RutaFila): Ruta {
  return {
    ...fila,
    id: JSON.stringify([fila.nombre, fila.municipio, fila.estado]),
    itinerario: itinerario.map((punto) => ({
      clase: punto.hito ? "Hito" : "Parada",
      id: punto.hito ? JSON.stringify(punto.hito) : punto.parada!,
      nombre: punto.nombre,
    })),
  };
}

export async function listRutas(
  filtros: { tipo?: string; municipio?: string; categoria?: string } = {},
): Promise<Ruta[]> {
  const condiciones: string[] = [];
  const valores: unknown[] = [];
  if (filtros.tipo) {
    valores.push(filtros.tipo);
    condiciones.push(`r.tipo = $${valores.length}`);
  }
  if (filtros.municipio) {
    valores.push(filtros.municipio);
    condiciones.push(`r.municipio_ruta = $${valores.length}`);
  }
  if (filtros.categoria) {
    valores.push(filtros.categoria);
    condiciones.push(
      `EXISTS (
         SELECT 1 FROM ruta_categoria rc
          WHERE (rc.nombre_ruta, rc.municipio_ruta, rc.estado_ruta) =
                (r.nombre_ruta, r.municipio_ruta, r.estado_ruta)
            AND rc.nombre_categoria = $${valores.length}
       )`,
    );
  }
  const donde = condiciones.length ? `WHERE ${condiciones.join(" AND ")} ` : "";
  const { rows } = await db.query<RutaFila>(
    `${seleccionarRutas} ${donde}ORDER BY r.nombre_ruta, r.municipio_ruta, r.estado_ruta`,
    valores,
  );
  return rows.map(prepararRuta);
}

export async function getRuta(clave: ClaveRuta, executor: Queryable = db): Promise<Ruta | null> {
  const { rows } = await executor.query<RutaFila>(
    `${seleccionarRutas} WHERE ${claveDeRuta} = ${valoresClave}`, clave,
  );
  return rows[0] ? prepararRuta(rows[0]) : null;
}

export async function guardarRuta(body: Record<string, unknown>, anterior?: ClaveRuta) {
  const datos = validarRuta(body);
  const { clave, tipo, duracionMin, mejorHorario, dificultad, creador } = datos;
  return withTransaction(async (tx) => {
    const valores = [...clave, tipo, duracionMin, mejorHorario, dificultad, creador];
    if (anterior) {
      const { rows } = await tx.query(
        `UPDATE ruta SET nombre_ruta=$1, municipio_ruta=$2, estado_ruta=$3, tipo=$4,
           duracion_estimada=$5, mejor_horario_inicio=$6, nivel_dificultad=$7, nro_documento=$8
         WHERE ${camposClave} = ($9, $10, $11) RETURNING nombre_ruta`,
        [...valores, ...anterior],
      );
      if (!rows.length) return null;
    } else {
      await tx.query(
        `INSERT INTO ruta (nombre_ruta, municipio_ruta, estado_ruta, tipo,
           duracion_estimada, mejor_horario_inicio, nivel_dificultad, nro_documento)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`, valores,
      );
    }

    const colecciones = [
      ["ruta_categoria", "nombre_categoria", datos.categorias],
      ["ruta_guia", "id_guia", datos.guias],
      ["ruta_via", "codigo_via", datos.vias],
      ["dinamica_preferencia_transporte", "modo", datos.preferencias],
    ] as const;
    for (const [tabla, campo, elementos] of colecciones) {
      if (anterior) await tx.query(`DELETE FROM ${tabla} WHERE ${camposClave} = ${valoresClave}`, clave);
      if (elementos.length) {
        await tx.query(
          `INSERT INTO ${tabla} (nombre_ruta, municipio_ruta, estado_ruta, ${campo})
           SELECT $1, $2, $3, elemento FROM unnest($4::text[]) AS elementos(elemento)`,
          [...clave, [...new Set(elementos)]],
        );
      }
    }
    await tx.query("CALL reemplazar_itinerario($1, $2, $3, $4::jsonb)", [ ...clave, JSON.stringify(datos.itinerario) ]);
    return getRuta(clave, tx);
  });
}

export async function deleteRuta(clave: ClaveRuta): Promise<boolean> {
  const { rows } = await db.query(
    `DELETE FROM ruta WHERE ${camposClave} = ${valoresClave} RETURNING nombre_ruta`, clave,
  );
  return rows.length > 0;
}

export async function catalogosRuta(): Promise<CatalogosRuta> {
  const [base, hitos, paradas, vias, guias, visitantes] = await Promise.all([
    getCatalogos(),
    db.query<{ clave: ClaveHito; nombre: string }>(`
      SELECT json_build_array(nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado) AS clave,
             concat_ws(' · ', nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado) AS nombre
      FROM hito WHERE estado_operativo <> 'cerrado permanentemente'
      ORDER BY nombre_hito, nombre_estado, nombre_municipio, nombre_parroquia`),
    db.query<CatalogosRuta["paradas"][number]>(`
      SELECT codigo_oficial AS id, nombre, codigo_via AS via FROM parada ORDER BY nombre, codigo_oficial`),
    db.query<CatalogosRuta["vias"][number]>(`
      SELECT codigo AS id, nombre, ARRAY(SELECT modo FROM via_modo_permitido
        WHERE codigo_via = via.codigo ORDER BY modo) AS modos
      FROM via ORDER BY nombre, codigo`),
    db.query<OpcionRuta>(`
      SELECT id_guia AS id, concat_ws(' · ', zona_asignada, licencia) AS nombre FROM guia ORDER BY zona_asignada, licencia`),
    db.query<OpcionRuta>(`
      SELECT documento_ref AS id, concat_ws(' · ', concat_ws(' ', nombres, apellidos), nro_documento) AS nombre
      FROM visitante ORDER BY apellidos, nombres, documento_ref`),
  ]);
  return {
    estados: base.estados,
    municipios: base.municipios,
    categorias: base.categorias,
    hitos: hitos.rows.map(({ clave, nombre }) => ({ id: JSON.stringify(clave), nombre })),
    paradas: paradas.rows,
    vias: vias.rows,
    guias: guias.rows,
    visitantes: visitantes.rows,
  };
}

/**
 * Rutas dinámicas que arma un visitante. El servidor fija el tipo y el creador con el
 * documento de la sesión, y deriva el territorio de origen, las categorías y las vías
 * de los puntos elegidos: el cliente no puede atribuirle la ruta a otro visitante.
 */
export async function crearRutaDinamica(
  documento: string,
  body: Record<string, unknown>,
): Promise<Ruta> {
  const nombre = requiredString(body.nombre, "nombre", 80);
  const preferencias = (optionalStringArray(body.preferencias, "preferencias", 30) ?? [])
    .map((modo) => requiredEnum(modo, "preferencias", MODOS_RUTA));
  if (!preferencias.length) {
    throw new ValidationError(
      "preferencias",
      "Elegí al menos una preferencia de transporte: cada vía de la ruta debe admitir alguna.",
    );
  }
  const itinerario = parsearItinerario(body.itinerario);

  const clavesHito = itinerario.flatMap((punto) => ("hito" in punto ? [punto.hito] : []));
  const codigosParada = itinerario.flatMap((punto) =>
    "parada" in punto ? [punto.parada] : [],
  );

  if (!clavesHito.length) {
    throw new ValidationError(
      "itinerario",
      "El itinerario debe incluir al menos un hito: de él sale el territorio de origen.",
    );
  }
  const [, , municipio, estado] = clavesHito[0];
  const partes = (indice: 0 | 1 | 2 | 3) => clavesHito.map((clave) => clave[indice]);

  const { rows: categorias } = await db.query<{ nombre_categoria: string }>(
    `SELECT DISTINCT hc.nombre_categoria
       FROM hito_categoria hc
       JOIN unnest($1::text[], $2::text[], $3::text[], $4::text[])
            AS sel(nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
         ON hc.nombre_hito = sel.nombre_hito
        AND hc.nombre_parroquia = sel.nombre_parroquia
        AND hc.nombre_municipio = sel.nombre_municipio
        AND hc.nombre_estado = sel.nombre_estado`,
    [partes(0), partes(1), partes(2), partes(3)],
  );
  if (!categorias.length) {
    throw new ValidationError(
      "itinerario",
      "Los hitos elegidos no tienen ninguna categoría asignada.",
    );
  }

  const { rows: vias } = await db.query<{ codigo_via: string }>(
    `SELECT DISTINCT p.codigo_via
       FROM parada p
      WHERE p.codigo_oficial = ANY($1::text[])
      UNION
     SELECT DISTINCT p.codigo_via
       FROM parada_cercana_hito pch
       JOIN parada p USING (codigo_oficial)
       JOIN unnest($2::text[], $3::text[], $4::text[], $5::text[])
            AS sel(nombre_hito, nombre_parroquia, nombre_municipio, nombre_estado)
         ON pch.nombre_hito = sel.nombre_hito
        AND pch.nombre_parroquia = sel.nombre_parroquia
        AND pch.nombre_municipio = sel.nombre_municipio
        AND pch.nombre_estado = sel.nombre_estado`,
    [codigosParada, partes(0), partes(1), partes(2), partes(3)],
  );
  if (!vias.length) {
    throw new ValidationError(
      "itinerario",
      "Ninguna parada del itinerario ni de los hitos elegidos aporta una vía a la ruta.",
    );
  }
  const codigosVia = vias.map((fila) => fila.codigo_via);

  if (preferencias.length) {
    const { rows: sinModo } = await db.query<{ codigo: string }>(
      `SELECT v.codigo
         FROM via v
        WHERE v.codigo = ANY($1::text[])
          AND NOT EXISTS (
            SELECT 1 FROM via_modo_permitido m
             WHERE m.codigo_via = v.codigo
               AND m.modo = ANY($2::text[])
          )`,
      [codigosVia, preferencias],
    );
    if (sinModo.length) {
      throw new ValidationError(
        "preferencias",
        `La vía ${sinModo[0].codigo} no admite ninguno de los modos elegidos.`,
      );
    }
  }

  const creada = await guardarRuta({
    nombre,
    municipio,
    estado,
    tipo: "Dinámica",
    duracionMin:
      typeof body.duracionMin === "number" ? body.duracionMin : 45 * itinerario.length,
    mejorHorario: typeof body.mejorHorario === "string" ? body.mejorHorario : "08:00",
    dificultad: body.dificultad ?? "Media",
    creador: documento,
    categorias: categorias.map((fila) => fila.nombre_categoria),
    guias: [],
    vias: codigosVia,
    preferencias,
    itinerario: body.itinerario,
  });
  if (!creada) throw new Error("La ruta se guardó pero no se pudo leer de vuelta.");
  return creada;
}

/** Rutas dinámicas que creó un visitante, para su sección "Mis rutas". */
export async function listarRutasDeVisitante(documento: string): Promise<Ruta[]> {
  const { rows } = await db.query<RutaFila>(
    `${seleccionarRutas} WHERE r.nro_documento = $1
      ORDER BY r.nombre_ruta, r.municipio_ruta, r.estado_ruta`,
    [documento],
  );
  return rows.map(prepararRuta);
}
