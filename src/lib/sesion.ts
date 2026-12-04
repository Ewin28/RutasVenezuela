import { cookies } from "next/headers";
import {
  COOKIE_SESION,
  DURACION_SESION_SEGUNDOS,
  crearToken,
  verificarToken,
} from "@/lib/sesion-token";
import type { Sesion } from "@/lib/sesion-tipos";

/**
 * Crea la cookie de sesión. Solo se puede llamar desde un route handler o una
 * server action, que son los contextos donde Next permite escribir cookies.
 */
export async function crearSesion(datos: Omit<Sesion, "exp">): Promise<Sesion> {
  const almacen = await cookies();
  const token = crearToken(datos);
  almacen.set(COOKIE_SESION, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DURACION_SESION_SEGUNDOS,
  });
  return verificarToken(token) as Sesion;
}

export async function leerSesion(): Promise<Sesion | null> {
  const almacen = await cookies();
  const token = almacen.get(COOKIE_SESION)?.value;
  return token ? verificarToken(token) : null;
}

export async function borrarSesion(): Promise<void> {
  const almacen = await cookies();
  almacen.delete(COOKIE_SESION);
}
