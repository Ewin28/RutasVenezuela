"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/lib/cx";
import { NAV, PENDING, findNavLocation } from "@/lib/nav";
import { ETIQUETA_TIPO, iniciales, type Sesion } from "@/lib/sesion-tipos";
import { BotonSalir } from "@/components/layout/BotonSalir";
import { VisitanteShell } from "@/components/layout/VisitanteShell";

type IconName =
  | "home"
  | "map"
  | "route"
  | "landmark"
  | "users"
  | "signpost"
  | "pulse"
  | "ticket"
  | "star"
  | "search"
  | "chart"
  | "menu";

function Icon({ name, className }: { name: IconName; className?: string }) {
  const paths: Record<IconName, React.ReactNode> = {
    home: (
      <>
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V21h14V9.5" />
      </>
    ),
    map: (
      <>
        <path d="m9 4-6 2v14l6-2 6 2 6-2V4l-6 2-6-2Z" />
        <path d="M9 4v14M15 6v14" />
      </>
    ),
    route: (
      <>
        <circle cx="6" cy="19" r="2.5" />
        <circle cx="18" cy="5" r="2.5" />
        <path d="M8.5 19H14a4 4 0 0 0 0-8H9a4 4 0 0 1 0-8h6.5" />
      </>
    ),
    landmark: (
      <>
        <path d="M3 21h18" />
        <path d="M5 21V10M19 21V10" />
        <path d="M3 10h18L12 4 3 10Z" />
      </>
    ),
    users: (
      <>
        <path d="M16 19v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V19" />
        <circle cx="9.5" cy="7.5" r="3.5" />
        <path d="M17 11a3 3 0 1 0 0-6" />
        <path d="M21 19v-1a3.5 3.5 0 0 0-2.5-3.35" />
      </>
    ),
    signpost: (
      <>
        <path d="M12 3v18" />
        <path d="M5 7h11l3 3-3 3H5z" />
        <path d="M19 15H8l-3 3 3 3h11z" />
      </>
    ),
    pulse: <path d="M3 12h4l2.5-6 4 12 2.5-6h5" />,
    ticket: (
      <>
        <path d="M3 9a2.5 2.5 0 0 0 0 5v4h18v-4a2.5 2.5 0 0 1 0-5V5H3v4Z" />
        <path d="M13 5v2M13 11v2M13 17v2" />
      </>
    ),
    star: <path d="m12 3 2.7 5.7 6.3.8-4.6 4.4 1.2 6.1-5.6-3-5.6 3 1.2-6.1L3 9.5l6.3-.8L12 3Z" />,
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </>
    ),
    chart: <path d="M4 20V11M10 20V4M16 20v-6M22 20H2" />,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  };

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

const SECTION_ICON: Record<string, IconName> = {
  Territorio: "map",
  Movilidad: "route",
  Patrimonio: "landmark",
  Actores: "users",
  Rutas: "signpost",
  Monitoreo: "pulse",
  Comercial: "ticket",
  Comunidad: "star",
  Búsqueda: "search",
  Reportes: "chart",
};

function BrandMark() {
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10 ring-1 ring-white/20">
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
  );
}

export function AppShell({
  children,
  sesion,
}: {
  children: React.ReactNode;
  sesion: Sesion | null;
}) {
  const pathname = usePathname();

  if (pathname.startsWith("/ingresar")) {
    return <>{children}</>;
  }

  if (pathname.startsWith("/explorar")) {
    return <VisitanteShell sesion={sesion}>{children}</VisitanteShell>;
  }

  const location = findNavLocation(pathname);

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[linear-gradient(120deg,#0a2e35,#0e5f63_60%,#14787c)] text-white shadow-[0_14px_30px_-24px_rgba(0,0,0,0.8)]">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-3 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <BrandMark />
            <span className="leading-tight">
              <span className="block text-[15px] font-semibold tracking-tight">
                RutasVenezuela
              </span>
              <span className="hidden text-[9.5px] font-medium uppercase tracking-[0.22em] text-white/55 sm:block">
                Turismo y cultura
              </span>
            </span>
          </Link>

          <nav
            aria-label="Ruta de navegación"
            className="ml-auto hidden text-[11px] text-white/55 md:block"
          >
            <ol className="flex items-center gap-2">
              <li>
                <Link href="/" className="transition-colors hover:text-white">
                  Inicio
                </Link>
              </li>
              <li aria-hidden>/</li>
              {pathname === "/" ? (
                <li className="font-medium text-white">Panel</li>
              ) : (
                <>
                  <li>{location.section}</li>
                  <li aria-hidden>/</li>
                  <li className="font-medium text-white">{location.label}</li>
                </>
              )}
            </ol>
          </nav>

          <Link
            href="/explorar"
            className="ml-3 hidden h-8 items-center gap-1.5 rounded-full border border-white/20 px-3 text-[11.5px] font-medium text-white/85 transition-colors hover:bg-white/10 md:inline-flex"
          >
            <Icon name="search" className="size-3.5" />
            Modo visitante
          </Link>

          {sesion ? (
            <div className="ml-3 hidden items-center gap-2.5 border-l border-white/15 pl-3 md:flex">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/10 text-[10.5px] font-semibold ring-1 ring-white/20">
                {iniciales(sesion.nombre)}
              </span>
              <span className="leading-tight">
                <span className="block max-w-[150px] truncate text-[11.5px] font-medium">
                  {sesion.nombre}
                </span>
                <span className="block text-[9px] font-medium uppercase tracking-[0.16em] text-white/50">
                  {ETIQUETA_TIPO[sesion.tipo] ?? sesion.tipo}
                </span>
              </span>
              <BotonSalir className="ml-1 rounded-full border border-white/20 px-2.5 py-1 text-[10.5px] font-medium text-white/75 transition-colors hover:bg-white/10" />
            </div>
          ) : (
            <Link
              href="/ingresar"
              className="ml-3 hidden h-8 items-center rounded-full bg-white/10 px-3.5 text-[11.5px] font-semibold text-white ring-1 ring-white/20 transition-colors hover:bg-white/15 md:inline-flex"
            >
              Iniciar sesión
            </Link>
          )}

          <details className="relative ml-auto md:hidden">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg border border-white/20 px-3 py-1.5 text-[12px] font-medium text-white/90 transition-colors hover:bg-white/10 [&::-webkit-details-marker]:hidden">
              <Icon name="menu" className="size-4" />
              Menú
            </summary>
            <div className="absolute right-0 top-11 z-50 max-h-[70vh] w-72 overflow-y-auto rounded-xl border border-line bg-surface p-3 text-ink shadow-lift">
              {sesion ? (
                <div className="mb-2 flex items-center gap-2.5 rounded-lg bg-canvas/70 px-3 py-2">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent/10 text-[10px] font-semibold text-accent">
                    {iniciales(sesion.nombre)}
                  </span>
                  <span className="min-w-0 leading-tight">
                    <span className="block truncate text-[12.5px] font-semibold text-ink">
                      {sesion.nombre}
                    </span>
                    <span className="block text-[9.5px] font-medium uppercase tracking-[0.14em] text-muted">
                      {ETIQUETA_TIPO[sesion.tipo] ?? sesion.tipo}
                    </span>
                  </span>
                  <BotonSalir className="ml-auto rounded-full border border-line-strong px-2.5 py-1 text-[10.5px] font-medium text-ink-soft transition-colors hover:border-accent/40 hover:text-accent" />
                </div>
              ) : (
                <Link
                  href="/ingresar"
                  className="mb-2 flex items-center gap-2 rounded-lg border border-accent/20 bg-accent/5 px-3 py-2 text-[13px] font-semibold text-accent"
                >
                  <Icon name="search" className="size-4" />
                  Iniciar sesión
                </Link>
              )}
              <Link
                href="/"
                className={cx(
                  "flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium",
                  pathname === "/"
                    ? "bg-accent/10 text-accent"
                    : "text-ink-soft hover:bg-canvas",
                )}
              >
                <Icon name="home" className="size-4" />
                Panel
              </Link>
              <Link
                href="/explorar"
                className="mt-2 flex items-center gap-2 rounded-lg border border-accent/20 bg-accent/5 px-3 py-2 text-[13px] font-semibold text-accent"
              >
                <Icon name="search" className="size-4" />
                Modo visitante
              </Link>
              {NAV.map((section) => (
                <div key={section.title} className="mt-3">
                  <p className="px-3 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-soft">
                    {section.title}
                  </p>
                  <ul className="mt-1 space-y-0.5">
                    {section.items.map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          className={cx(
                            "block rounded-md px-3 py-1.5 text-[12.5px]",
                            isActive(item.href)
                              ? "bg-accent/10 font-semibold text-accent"
                              : "text-ink-soft hover:bg-canvas",
                          )}
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </details>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1400px]">
        <aside className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-64 shrink-0 overflow-y-auto border-r border-line bg-surface/80 px-4 py-5 backdrop-blur md:block">
          <nav aria-label="Secciones" className="space-y-5">
            <Link
              href="/"
              className={cx(
                "flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors",
                pathname === "/"
                  ? "bg-accent/10 font-semibold text-accent"
                  : "text-ink-soft hover:bg-canvas hover:text-ink",
              )}
            >
              <Icon name="home" className="size-4" />
              Panel
            </Link>

            {NAV.map((section) => (
              <div key={section.title}>
                <p className="flex items-center gap-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-soft">
                  {SECTION_ICON[section.title] ? (
                    <Icon
                      name={SECTION_ICON[section.title]}
                      className="size-3.5 text-accent/70"
                    />
                  ) : null}
                  {section.title}
                </p>
                <ul className="mt-1.5 ml-4 space-y-0.5 border-l border-line pl-2">
                  {section.items.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className={cx(
                          "block rounded-md px-2.5 py-1.5 text-[12.5px] leading-snug transition-colors",
                          isActive(item.href)
                            ? "bg-accent/10 font-semibold text-accent"
                            : "text-ink-soft hover:bg-canvas hover:text-ink",
                        )}
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-800">
                Pendiente
              </p>
              <ul className="mt-1.5 space-y-1 text-[11px] leading-snug text-amber-900/80">
                {PENDING.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </nav>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
