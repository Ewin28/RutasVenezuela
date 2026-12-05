import { db } from "@/lib/db";
import { fail, handleError, json, readJson } from "@/lib/http";
import { verificarContrasena } from "@/lib/password";
import { borrarSesion, crearSesion, leerSesion } from "@/lib/sesion";
import { esRolSesion } from "@/lib/sesion-token";
import { ValidationError } from "@/server/validation";

export const dynamic = "force-dynamic";

const TIPOS_EMPLEADO = new Set(["COMERCIO", "GUIA", "INSTITUCION"]);

type FilaLogin = {
  id_usuario: string;
  tipo: string;
  contrasena: string;
  nombre: string | null;
  documento: string | null;
};

const SQL_LOGIN = `
  SELECT u.id_usuario, u.tipo, u.contrasena, u.nro_documento AS documento,
         CASE u.tipo
           WHEN 'VISITANTE'   THEN v.nombres || ' ' || v.apellidos
           WHEN 'COMERCIO'    THEN c.razon_social
           WHEN 'INSTITUCION' THEN i.denominacion
           WHEN 'GUIA'        THEN 'Guía ' || g.id_guia
         END AS nombre
    FROM usuario u
    LEFT JOIN visitante v   ON v.nro_documento = u.nro_documento
    LEFT JOIN comercio c    ON c.rif = u.rif_comercio
    LEFT JOIN institucion i ON i.rif = u.rif_institucion
    LEFT JOIN guia g        ON g.id_guia = u.id_guia
   WHERE u.id_usuario = $1
`;

export async function GET() {
  return json({ data: await leerSesion() });
}

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const modo = body.modo;
    const usuario = typeof body.usuario === "string" ? body.usuario.trim() : "";
    const contrasena = typeof body.contrasena === "string" ? body.contrasena : "";

    if (!esRolSesion(modo)) {
      throw new ValidationError("modo", "Elegí si entrás como empleado o como visitante.");
    }
    if (!usuario) {
      throw new ValidationError("usuario", "Escribí tu usuario.");
    }
    if (!contrasena) {
      throw new ValidationError("contrasena", "Escribí tu contraseña.");
    }

    const { rows } = await db.query<FilaLogin>(SQL_LOGIN, [usuario]);
    const fila = rows[0];

    // La contraseña se verifica antes de revelar el tipo de cuenta.
    if (!fila || !verificarContrasena(contrasena, fila.contrasena)) {
      return fail(401, "credenciales_invalidas", "Usuario o contraseña incorrectos.");
    }

    const esEmpleado = TIPOS_EMPLEADO.has(fila.tipo);
    if (modo === "empleado" && !esEmpleado) {
      return fail(
        403,
        "rol_incorrecto",
        "Esa cuenta es de visitante. Entrá por la pestaña Visitante.",
      );
    }
    if (modo === "visitante" && fila.tipo !== "VISITANTE") {
      return fail(
        403,
        "rol_incorrecto",
        "Esa cuenta es de empleado. Entrá por la pestaña Empleado.",
      );
    }

    const sesion = await crearSesion({
      rol: modo,
      usuario: fila.id_usuario,
      nombre: fila.nombre ?? fila.id_usuario,
      tipo: fila.tipo,
      documento: fila.documento ?? null,
    });
    return json({ data: sesion });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE() {
  await borrarSesion();
  return new Response(null, { status: 204 });
}
