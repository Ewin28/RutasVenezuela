import { handleError, json } from "@/lib/http";
import { listarMovilidad } from "@/server/movilidad";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return json({ data: await listarMovilidad() });
  } catch (error) {
    return handleError(error);
  }
}
