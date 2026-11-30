import { handleError, json, readJson } from "@/lib/http";
import { listarCredenciales, guardarCredencial } from "@/server/comercial";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return json({ data: await listarCredenciales() });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    return json({ data: await guardarCredencial(await readJson(request)) }, 201);
  } catch (error) {
    return handleError(error);
  }
}
