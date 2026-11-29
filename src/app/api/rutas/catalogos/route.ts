import { handleError, json } from "@/lib/http";
import { catalogosRuta } from "@/server/rutas";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return json({ data: await catalogosRuta() });
  } catch (error) {
    return handleError(error);
  }
}
