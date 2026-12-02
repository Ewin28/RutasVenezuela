import { handleError, json } from "@/lib/http";
import { getCatalogosReportes } from "@/server/reportes";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return json({ data: await getCatalogosReportes() });
  } catch (error) {
    return handleError(error);
  }
}
