import { db } from "@/lib/db";
import type { ResultadoVerificacion } from "@/lib/comercial";
import { claveFirmaCredencial, comprobarFirmaCredencial } from "@/server/firma-credencial";

export async function comprobarCredencialRegistrada(token: unknown) {
  const partes = comprobarFirmaCredencial(token, claveFirmaCredencial());
  const { rows: [fila] } = await db.query<ResultadoVerificacion>(
    "SELECT registrar_verificacion_credencial($1,$2,$3::uuid,$4) AS estado",
    [partes.huella, partes.codigo, partes.emision, partes.error],
  );
  return { estado: fila.estado, codigo: partes.codigo, emision: partes.emision };
}

export async function verificarCredencial(token: unknown): Promise<ResultadoVerificacion> {
  const { estado } = await comprobarCredencialRegistrada(token);
  return { estado };
}
