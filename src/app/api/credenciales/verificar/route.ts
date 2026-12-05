import { handleError, readJson } from "@/lib/http";
import { verificarCredencial } from "@/server/verificador-credencial";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const { token } = await readJson(request);
    const data = await verificarCredencial(token);
    return Response.json({ data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleError(error);
  }
}
