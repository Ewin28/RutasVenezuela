"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/lib/cx";
import { NAV, PENDING, findNavLocation } from "@/lib/nav";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const location = findNavLocation(pathname);

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 flex h-11 items-center gap-4 bg-ink px-4 text-white">
        <Link href="/" className="text-[13px] font-semibold tracking-tight">
          RutasVenezuela
        </Link>
        <nav
          aria-label="Ruta de navegación"
          className="ml-auto hidden text-[10px] text-slate-300 sm:block"
        >
          <ol className="flex items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-white">
                RutasVenezuela
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li>{location.section}</li>
            <li aria-hidden>/</li>
            <li className="text-white">{location.label}</li>
          </ol>
        </nav>
      </header>

      <div className="flex min-h-[calc(100dvh-2.75rem)]">
        <aside className="hidden w-52 shrink-0 border-r border-line bg-surface px-3 py-4 md:block">
          <nav aria-label="Secciones" className="space-y-4">
            <div>
              <Link
                href="/"
                className={cx(
                  "block rounded-sm px-2 py-1 text-[11.5px]",
                  pathname === "/"
                    ? "bg-canvas font-semibold text-ink"
                    : "text-ink-soft hover:bg-canvas",
                )}
              >
                Panel
              </Link>
            </div>
            {NAV.map((section) => (
              <div key={section.title}>
                <p className="px-2 text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-soft">
                  {section.title}
                </p>
                <ul className="mt-1 space-y-0.5">
                  {section.items.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className={cx(
                          "block rounded-sm px-2 py-1 text-[11.5px]",
                          pathname === item.href
                            ? "bg-canvas font-semibold text-ink"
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

            <div className="border-t border-line pt-3">
              <p className="px-2 text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-soft">
                Pendiente
              </p>
              <ul className="mt-1 space-y-0.5 px-2 text-[10.5px] leading-snug text-muted-soft">
                {PENDING.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </nav>
        </aside>

        <main className="min-w-0 flex-1 p-4 sm:p-6">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
