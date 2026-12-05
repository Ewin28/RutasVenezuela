import { handleError, json, readJson } from "@/lib/http";
import { crearCategoria, listarCategorias } from "@/server/categorias";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return json({ data: await listarCategorias() });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const data = await crearCategoria(await readJson(request));
    return json({ data }, 201);
  } catch (error) {
    return handleError(error);
  }
}
