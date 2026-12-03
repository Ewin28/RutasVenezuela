import { handleError, json } from "@/lib/http";
import { catalogosReportesComerciales } from "@/server/reportes-operativos";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return json({ data: await catalogosReportesComerciales() });
  } catch (error) {
    return handleError(error);
  }
}
