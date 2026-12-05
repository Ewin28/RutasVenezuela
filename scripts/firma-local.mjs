import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

// La clave de demostración sigue a la base de desarrollo y nunca se versiona.
export async function cargarFirmaLocal(directorio) {
  if (process.env.CREDENCIAL_FIRMA_CLAVE) return process.env.CREDENCIAL_FIRMA_CLAVE;
  const archivo = path.join(directorio, "rv-firma.key");
  try {
    return (await readFile(archivo, "utf8")).trim();
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  const nuevaClave = randomBytes(32).toString("hex");
  try {
    await writeFile(archivo, nuevaClave, { flag: "wx", mode: 0o600 });
    return nuevaClave;
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    return (await readFile(archivo, "utf8")).trim();
  }
}
