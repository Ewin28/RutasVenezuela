import { handleError, json } from "@/lib/http";
import { catalogosSeguimiento } from "@/server/seguimiento";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return json({ data: await catalogosSeguimiento() });
  } catch (error) {
    return handleError(error);
  }
}
