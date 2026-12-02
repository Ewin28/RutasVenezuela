import { handleError, json } from "@/lib/http";
import { listarActores } from "@/server/actores";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return json({ data: await listarActores() });
  } catch (error) {
    return handleError(error);
  }
}
