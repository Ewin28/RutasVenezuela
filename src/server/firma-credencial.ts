import { createHmac, timingSafeEqual } from "node:crypto";

const patron = /^(RV1-([A-Z0-9]+(?:-[A-Z0-9]+)*)-([0-9a-f]{32}))-([0-9a-f]{64})$/;
const MAX_TOKEN = 142;

export class FirmaNoConfigurada extends Error {
  constructor() {
    super("Falta configurar la clave del verificador de credenciales.");
  }
}

export function claveFirmaCredencial(): Buffer {
  const secreto = process.env.CREDENCIAL_FIRMA_CLAVE;
  if (!secreto || !/^[0-9a-f]{64}$/i.test(secreto)) throw new FirmaNoConfigurada();
  return Buffer.from(secreto, "hex");
}

function mac(clave: Buffer, dominio: string, contenido: string) {
  return createHmac("sha256", clave).update(dominio).update("\0").update(contenido).digest();
}

export function firmarCredencial(codigo: string, emision: string, clave: Buffer) {
  const mensaje = `RV1-${codigo}-${emision.replaceAll("-", "").toLowerCase()}`;
  return `${mensaje}-${mac(clave, "credencial", mensaje).toString("hex")}`;
}

export function comprobarFirmaCredencial(valor: unknown, clave: Buffer) {
  const texto = typeof valor === "string" ? valor.trim() : "";
  const huella = mac(clave, "bitacora", texto.slice(0, 512)).toString("hex");
  const partes = texto.length <= MAX_TOKEN ? patron.exec(texto) : null;
  if (!partes || partes[2].length > 40) {
    return { huella, error: "Formato inválido", codigo: null, emision: null };
  }

  const [, mensaje, codigo, compacto, firma] = partes;
  if (!timingSafeEqual(mac(clave, "credencial", mensaje), Buffer.from(firma, "hex"))) {
    return { huella, error: "Firma inválida", codigo: null, emision: null };
  }

  const emision = [compacto.slice(0, 8), compacto.slice(8, 12), compacto.slice(12, 16),
    compacto.slice(16, 20), compacto.slice(20)].join("-");
  return { huella, error: null, codigo, emision };
}
