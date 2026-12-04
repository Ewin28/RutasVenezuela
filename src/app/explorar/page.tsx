import type { Metadata } from "next";
import { ExplorarCatalogo } from "@/components/visitante/ExplorarCatalogo";
import { listHitos } from "@/server/hitos";
import { listRutas } from "@/server/rutas";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Explorar · RutasVenezuela",
  description:
    "Catálogo público de rutas turísticas y hitos patrimoniales de Venezuela.",
};

export default async function ExplorarPage() {
  const [rutas, hitos] = await Promise.all([listRutas(), listHitos()]);

  return <ExplorarCatalogo rutas={rutas} hitos={hitos} />;
}
