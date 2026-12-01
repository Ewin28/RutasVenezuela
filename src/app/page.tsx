import Link from "next/link";
import { Card, Panel } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { NAV, PENDING } from "@/lib/nav";

export default function HomePage() {
  return (
    <div>
      <PageHeader
        title="Panel"
        description="Interfaz construida a partir de los mockups de la Primera Entrega (sección 3) y de los requisitos de la sección 2."
        hint="Las pantallas leen y escriben en PostgreSQL a través de la API; si la base no responde, la pantalla lo informa y deshabilita las escrituras."
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,320px)]">
        <Card className="p-4">
          <Panel label="Módulos implementados">
            <ul className="grid gap-2 sm:grid-cols-2">
              {NAV.flatMap((section) =>
                section.items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="block rounded-sm border border-line px-3 py-2 transition-colors hover:border-line-strong hover:bg-canvas"
                    >
                      <span className="block text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-soft">
                        {section.title}
                      </span>
                      <span className="text-[12px] text-ink">{item.label}</span>
                    </Link>
                  </li>
                )),
              )}
            </ul>
          </Panel>
        </Card>

        <Card className="p-4">
          <Panel label="Pendiente de la Entrega 2">
            <ul className="space-y-1.5 text-[11.5px] leading-snug text-ink-soft">
              {PENDING.map((item) => (
                <li key={item} className="flex gap-2">
                  <span aria-hidden className="text-muted-soft">
                    ·
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-3 border-t border-line pt-2 text-[10.5px] leading-relaxed text-muted">
              Las 46 restricciones del ERE se implementan en la base con CHECK, UNIQUE,
              FOREIGN KEY, triggers y procedimientos; la interfaz solo captura y muestra
              datos.
            </p>
          </Panel>
        </Card>
      </div>
    </div>
  );
}
