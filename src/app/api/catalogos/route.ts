import { handleError, json } from "@/lib/http";
import { getCatalogos } from "@/server/catalogos";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return json({ data: await getCatalogos() });
  } catch (error) {
    return handleError(error);
  }
}
