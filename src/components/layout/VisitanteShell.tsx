"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/lib/cx";

const LINKS = [
  { href: "/explorar", label: "Explorar" },
  { href: "/explorar#rutas", label: "Rutas" },
  { href: "/explorar#hitos", label: "Hitos" },
];

function BrandMark() {
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent ring-1 ring-accent/20">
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

export function VisitanteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  function activo(href: string) {
    if (href.includes("#")) return false;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/85 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center gap-3 px-4 sm:px-6">
          <Link href="/explorar" className="flex items-center gap-2.5">
            <BrandMark />
            <span className="leading-tight">
              <span className="block text-[15px] font-semibold tracking-tight text-ink">
                RutasVenezuela
              </span>
              <span className="block text-[9.5px] font-medium uppercase tracking-[0.22em] text-muted">
                Turismo y cultura
              </span>
            </span>
          </Link>

          <nav aria-label="Portal de visitante" className="ml-auto hidden items-center gap-1 sm:flex">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cx(
                  "rounded-full px-3 py-1.5 text-[12.5px] font-medium transition-colors",
                  activo(link.href)
                    ? "bg-accent/10 text-accent"
                    : "text-ink-soft hover:bg-canvas hover:text-ink",
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <Link
            href="/"
            className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3.5 text-[12px] font-medium text-ink-soft transition-colors hover:border-accent/40 hover:text-accent sm:ml-3"
          >
            <span className="hidden sm:inline">Modo gestión</span>
            <span className="sm:hidden">Gestión</span>
            <span aria-hidden>→</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-7 sm:px-6 sm:py-10">
        {children}
      </main>

      <footer className="border-t border-line bg-surface/60">
        <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-2 px-4 py-6 text-[11px] text-muted sm:px-6">
          <p>RutasVenezuela · Sistemas de Bases de Datos, UCAB</p>
          <p>PostgreSQL 17 · Next.js 16</p>
        </div>
      </footer>
    </div>
  );
}
