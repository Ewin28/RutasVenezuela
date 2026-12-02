import { handleError, json } from "@/lib/http";
import { listarPatrimonio } from "@/server/patrimonio";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return json({ data: await listarPatrimonio() });
  } catch (error) {
    return handleError(error);
  }
}
