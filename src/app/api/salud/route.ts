import { json } from "@/lib/http";
import { getSalud } from "@/server/salud";

export const dynamic = "force-dynamic";

export async function GET() {
  return json(await getSalud());
}
