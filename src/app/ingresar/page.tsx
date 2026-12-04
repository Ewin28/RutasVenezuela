import type { Metadata } from "next";
import { IngresoForm } from "@/components/sesion/IngresoForm";

export const metadata: Metadata = {
  title: "Ingresar · RutasVenezuela",
  description:
    "Iniciá sesión como empleado para gestionar el catálogo o como visitante para explorar rutas e hitos.",
};

type Modo = "empleado" | "visitante";

function modoDe(valor: string | undefined): Modo {
  return valor === "visitante" ? "visitante" : "empleado";
}

function destinoSeguro(next: string | undefined, modo: Modo): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return null;
  if (modo === "visitante" && !next.startsWith("/explorar")) return null;
  return next;
}

const BENEFICIOS = [
  {
    titulo: "Backoffice completo",
    detalle: "Territorio, patrimonio, movilidad, actores, rutas y reportes.",
    icono: (
      <>
        <path d="M4 20V11M10 20V4M16 20v-6M22 20H2" />
      </>
    ),
  },
  {
    titulo: "Catálogo público",
    detalle: "Rutas e hitos con buscador, fichas, horarios y enlaces a Maps.",
    icono: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </>
    ),
  },
  {
    titulo: "Una sola base",
    detalle: "PostgreSQL 17 con restricciones, triggers y roles de seguridad.",
    icono: (
      <>
        <ellipse cx="12" cy="5" rx="8" ry="3" />
        <path d="M4 5v7c0 1.7 3.6 3 8 3s8-1.3 8-3V5" />
        <path d="M4 12v7c0 1.7 3.6 3 8 3s8-1.3 8-3v-7" />
      </>
    ),
  },
];

export default async function IngresarPage({
  searchParams,
}: {
  searchParams: Promise<{ modo?: string; next?: string }>;
}) {
  const params = await searchParams;
  const modo = modoDe(params.modo);

  return (
    <div className="grid min-h-dvh bg-canvas lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-[linear-gradient(150deg,#0a2e35,#0e5f63_55%,#14787c)] px-12 py-14 text-white lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)",
            backgroundSize: "28px 28px",
          }}
        />
        <div className="relative flex h-full flex-col justify-between gap-12">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-white/10 ring-1 ring-white/20">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.7}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-5"
                aria-hidden="true"
              >
                <path d="M12 21s-6-5.2-6-10a6 6 0 1 1 12 0c0 4.8-6 10-6 10Z" />
                <circle cx="12" cy="11" r="2.2" />
              </svg>
            </span>
            <span className="leading-tight">
              <span className="block text-[15px] font-semibold tracking-tight">
                RutasVenezuela
              </span>
              <span className="block text-[9.5px] font-medium uppercase tracking-[0.22em] text-white/55">
                Turismo y cultura
              </span>
            </span>
          </div>

          <div className="max-w-md">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-white/55">
              Plataforma de rutas turísticas
            </p>
            <h1 className="mt-3 text-[36px] font-semibold leading-[1.08] tracking-tight">
              Una sola base.
              <br />
              Dos formas de recorrerla.
            </h1>
            <p className="mt-4 text-[13.5px] leading-relaxed text-white/70">
              El mismo catálogo, el mismo motor y dos experiencias: gestión interna
              para el equipo y un portal de consulta para quien visita el país.
            </p>
            <ul className="mt-7 space-y-3">
              {BENEFICIOS.map((item) => (
                <li key={item.titulo} className="flex gap-3">
                  <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-white/10 ring-1 ring-white/15">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.7}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="size-4"
                      aria-hidden="true"
                    >
                      {item.icono}
                    </svg>
                  </span>
                  <span className="leading-snug">
                    <span className="block text-[12.5px] font-semibold">
                      {item.titulo}
                    </span>
                    <span className="block text-[11.5px] text-white/60">
                      {item.detalle}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-[10.5px] uppercase tracking-[0.18em] text-white/40">
            Proyecto de Sistemas de Bases de Datos · UCAB
          </p>
        </div>
      </aside>

      <main className="flex items-start justify-center px-4 py-10 sm:px-8 lg:items-center">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="grid size-9 place-items-center rounded-xl bg-accent/10 text-accent ring-1 ring-accent/20">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.7}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-5"
                aria-hidden="true"
              >
                <path d="M12 21s-6-5.2-6-10a6 6 0 1 1 12 0c0 4.8-6 10-6 10Z" />
                <circle cx="12" cy="11" r="2.2" />
              </svg>
            </span>
            <span className="leading-tight">
              <span className="block text-[15px] font-semibold tracking-tight text-ink">
                RutasVenezuela
              </span>
              <span className="block text-[9px] font-medium uppercase tracking-[0.2em] text-muted">
                Turismo y cultura
              </span>
            </span>
          </div>

          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
            Acceso
          </p>
          <h1 className="mt-2 text-[26px] font-semibold tracking-tight text-ink">
            Iniciar sesión
          </h1>
          <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
            Entrá como empleado para gestionar el catálogo o como visitante para
            explorar rutas, hitos y guías.
          </p>

          <div className="mt-6">
            <IngresoForm
              modoInicial={modo}
              destino={destinoSeguro(params.next, modo)}
            />
          </div>

          <p className="mt-6 text-center text-[10.5px] leading-relaxed text-muted-soft">
            La sesión se guarda en una cookie firmada que vence a las 8 horas.
          </p>
        </div>
      </main>
    </div>
  );
}
