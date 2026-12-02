import { handleError, json } from "@/lib/http";
import { getObservatorio } from "@/server/observatorio";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const observatorio = await getObservatorio({
      desde: params.get("desde") ?? undefined,
      hasta: params.get("hasta") ?? undefined,
      estado: params.get("estado") ?? undefined,
    });
    return json({ data: observatorio });
  } catch (error) {
    return handleError(error);
  }
}
