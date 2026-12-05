import { createHmac, timingSafeEqual } from "node:crypto";
import type { RolSesion, Sesion } from "@/lib/sesion-tipos";

export const COOKIE_SESION = "rv_sesion";
export const DURACION_SESION_SEGUNDOS = 8 * 60 * 60;

const DURACION_SESION_MS = DURACION_SESION_SEGUNDOS * 1000;
const SECRETO = process.env.SESSION_SECRET ?? "rutasvenezuela-dev-session-secret";

function firmar(cuerpo: string): string {
  return createHmac("sha256", SECRETO).update(cuerpo).digest("base64url");
}

/**
 * Crea un token firmado con HMAC-SHA256. El cuerpo es el JSON de la sesión y la
 * firma viaja separada por un punto; sin el secreto no se puede fabricar.
 */
export function crearToken(
  datos: Omit<Sesion, "exp">,
  ahora = Date.now(),
): string {
  const sesion: Sesion = { ...datos, exp: ahora + DURACION_SESION_MS };
  const cuerpo = Buffer.from(JSON.stringify(sesion), "utf8").toString("base64url");
  return `${cuerpo}.${firmar(cuerpo)}`;
}

/**
 * Devuelve la sesión si la firma es válida y no venció; en cualquier otro caso
 * devuelve `null`. También sirve en el proxy, que corre en runtime Node.
 */
export function verificarToken(token: string, ahora = Date.now()): Sesion | null {
  const [cuerpo, firma] = token.split(".");
  if (!cuerpo || !firma) return null;

  const esperada = Buffer.from(firmar(cuerpo));
  const recibida = Buffer.from(firma);
  if (esperada.length !== recibida.length) return null;
  if (!timingSafeEqual(esperada, recibida)) return null;

  let sesion: Sesion;
  try {
    sesion = JSON.parse(Buffer.from(cuerpo, "base64url").toString("utf8")) as Sesion;
  } catch {
    return null;
  }

  if (!sesion || typeof sesion !== "object") return null;
  if (sesion.rol !== "empleado" && sesion.rol !== "visitante") return null;
  if (typeof sesion.exp !== "number" || sesion.exp < ahora) return null;
  if (typeof sesion.usuario !== "string" || typeof sesion.nombre !== "string") {
    return null;
  }
  // Las cookies anteriores a `documento` siguen siendo válidas: se normaliza a null.
  sesion.documento = typeof sesion.documento === "string" ? sesion.documento : null;

  return sesion;
}

export function esRolSesion(valor: unknown): valor is RolSesion {
  return valor === "empleado" || valor === "visitante";
}
