import { handleError, json } from "@/lib/http";
import { catalogosComerciales } from "@/server/comercial";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return json({ data: await catalogosComerciales() });
  } catch (error) {
    return handleError(error);
  }
}
