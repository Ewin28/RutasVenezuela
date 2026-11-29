import { fail, handleError, json, readJson } from "@/lib/http";
import { borrarActividad, completarActividad, listarActividad, registrarActividad } from "@/server/seguimiento";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return json({ data: await listarActividad() });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    await registrarActividad(await readJson(request));
    return json({ data: await listarActividad() }, 201);
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    await completarActividad(await readJson(request));
    return json({ data: await listarActividad() });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    if (!(await borrarActividad(await readJson(request)))) {
      return fail(404, "not_found", "La actividad no existe.");
    }
    return json({ data: await listarActividad() });
  } catch (error) {
    return handleError(error);
  }
}
