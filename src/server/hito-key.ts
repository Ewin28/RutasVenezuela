import { ValidationError } from "@/server/validation";

export type HitoClave = {
  nombre: string;
  parroquia: string;
  municipio: string;
  estado: string;
};

/**
 * La tabla hito tiene clave primaria compuesta (nombre, parroquia, municipio,
 * estado), tal como la define el modelo relacional. Para exponerla en una URL
 * se codifican las cuatro partes separadas por "~".
 */
const SEPARADOR = "~";

export function encodeHitoClave(clave: HitoClave): string {
  return [clave.nombre, clave.parroquia, clave.municipio, clave.estado]
    .map((parte) => encodeURIComponent(parte))
    .join(SEPARADOR);
}

export function decodeHitoClave(raw: string): HitoClave {
  const partes = raw.split(SEPARADOR);
  if (partes.length !== 4) {
    throw new ValidationError(
      "clave",
      "La clave del hito debe tener cuatro partes: nombre, parroquia, municipio y estado.",
    );
  }

  let decodificadas: string[];
  try {
    decodificadas = partes.map((parte) => decodeURIComponent(parte));
  } catch {
    throw new ValidationError("clave", "La clave del hito tiene un formato inválido.");
  }

  if (decodificadas.some((parte) => parte.trim() === "")) {
    throw new ValidationError("clave", "Ninguna parte de la clave del hito puede estar vacía.");
  }

  const [nombre, parroquia, municipio, estado] = decodificadas;
  return { nombre, parroquia, municipio, estado };
}
