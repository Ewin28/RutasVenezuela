import { handleError, json } from "@/lib/http";
import { listarTerritorio } from "@/server/territorio";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return json({ data: await listarTerritorio() });
  } catch (error) {
    return handleError(error);
  }
}
