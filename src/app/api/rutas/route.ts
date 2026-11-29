import { handleError, json, readJson } from "@/lib/http";
import { guardarRuta, listRutas } from "@/server/rutas";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return json({ data: await listRutas() });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    return json({ data: await guardarRuta(await readJson(request)) }, 201);
  } catch (error) {
    return handleError(error);
  }
}
