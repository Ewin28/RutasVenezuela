import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESION, verificarToken } from "@/lib/sesion-token";

const INGRESO = "/ingresar";

/**
 * Guarda de navegación. No reemplaza la seguridad de la base: solo decide qué
 * pantallas puede abrir cada sesión.
 *
 * - Sin sesión: manda a /ingresar y recuerda el destino.
 * - Sesión de visitante: solo /explorar.
 * - Sesión de empleado: el backoffice completo; /explorar queda como vista previa.
 *
 * La API queda fuera del matcher para que las pruebas automatizadas sigan
 * ejerciendo los endpoints sin cookies.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get(COOKIE_SESION)?.value;
  const sesion = token ? verificarToken(token) : null;

  if (pathname === INGRESO) {
    if (!sesion) return NextResponse.next();
    const destino = sesion.rol === "visitante" ? "/explorar" : "/";
    return NextResponse.redirect(new URL(destino, request.url));
  }

  if (!sesion) {
    const destino = request.nextUrl.clone();
    destino.pathname = INGRESO;
    destino.search = "";
    destino.searchParams.set(
      "modo",
      pathname.startsWith("/explorar") ? "visitante" : "empleado",
    );
    destino.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(destino);
  }

  if (sesion.rol === "visitante" && !pathname.startsWith("/explorar")) {
    return NextResponse.redirect(new URL("/explorar", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|webmanifest)$).*)",
  ],
};
