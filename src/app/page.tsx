import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { NAV, PENDING } from "@/lib/nav";

const stats = [
  { value: "35", label: "tablas en PostgreSQL" },
  { value: "46", label: "restricciones del ERE" },
  { value: "12", label: "roles de seguridad" },
  { value: "161", label: "pruebas de API" },
];

export default function HomePage() {
  return (
    <div>
      <section className="relative overflow-hidden rounded-2xl bg-[linear-gradient(130deg,#0a2e35_0%,#0e5f63_55%,#14787c_100%)] px-6 py-8 text-white shadow-lift sm:px-10 sm:py-10">
        <div
          aria-hidden
          className="absolute -right-24 -top-24 size-72 rounded-full bg-white/10 blur-2xl"
        />
        <div
          aria-hidden
          className="absolute -bottom-32 right-24 size-72 rounded-full bg-amber-300/20 blur-3xl"
        />

        <p className="relative text-[10.5px] font-semibold uppercase tracking-[0.22em] text-white/55">
          Sistemas de Bases de Datos · UCAB
        </p>
        <h1 className="relative mt-3 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
          RutasVenezuela
        </h1>
        <p className="relative mt-3 max-w-2xl text-[13.5px] leading-relaxed text-white/75">
          Plataforma de rutas turísticas y culturales: patrimonio, movilidad, actores,
          reportes y seguridad sobre PostgreSQL. Segunda entrega del proyecto.
        </p>
        <div className="relative mt-6 flex flex-wrap gap-2">
          <Link
            href="/territorio"
            className="inline-flex h-10 items-center rounded-lg bg-white px-4 text-[13px] font-semibold text-accent-deep shadow-sm transition-colors hover:bg-sand"
          >
            Explorar módulos
          </Link>
          <Link
            href="/reportes/r-01"
            className="inline-flex h-10 items-center rounded-lg border border-white/25 px-4 text-[13px] font-medium text-white transition-colors hover:bg-white/10"
          >
            Ver reportes
          </Link>
          <Link
            href="/explorar"
            className="inline-flex h-10 items-center rounded-lg border border-amber-200/50 bg-amber-300/10 px-4 text-[13px] font-medium text-amber-50 transition-colors hover:bg-amber-300/20"
          >
            Modo visitante
          </Link>
        </div>
      </section>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="p-4">
            <p className="text-[24px] font-semibold tracking-tight text-accent">
              {stat.value}
            </p>
            <p className="mt-0.5 text-[11px] leading-snug text-muted">{stat.label}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-4 flex flex-wrap items-center gap-4 border-accent/20 bg-[linear-gradient(120deg,#e8f2ee,#f7f4ea)] p-5">
        <div className="min-w-0 flex-1">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-accent">
            Vista de visitante
          </p>
          <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">
            El catálogo público que ve el turista: rutas, hitos, fichas e itinerarios.
            Solo lectura, sobre la misma base de datos.
          </p>
        </div>
        <Link
          href="/explorar"
          className="inline-flex h-9 items-center rounded-lg bg-accent px-4 text-[12.5px] font-semibold text-white shadow-sm transition-colors hover:bg-accent-soft"
        >
          Abrir catálogo
        </Link>
      </Card>

      <div className="mt-8 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-semibold tracking-tight text-ink">Módulos</h2>
          <p className="mt-0.5 text-[12px] text-muted">
            Todas las pantallas leen y escriben en PostgreSQL a través de la API.
          </p>
        </div>
      </div>

      <div className="mt-4 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[NAV.slice(0, 3), NAV.slice(3, 6), NAV.slice(6)].map((column, index) => (
          <div key={index} className="flex flex-col gap-4">
            {column.map((section) => (
              <Card
                key={section.title}
                className="p-5 transition-shadow hover:shadow-lift"
              >
                <div className="flex items-center gap-2">
                  <span aria-hidden className="size-1.5 rounded-full bg-accent" />
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-accent">
                    {section.title}
                  </p>
                </div>
                <ul className="mt-2.5 space-y-0.5">
                  {section.items.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="group flex items-center justify-between gap-3 rounded-md px-2 py-1.5 text-[12.5px] text-ink-soft transition-colors hover:bg-canvas hover:text-ink"
                      >
                        <span>{item.label}</span>
                        <span
                          aria-hidden
                          className="text-[11px] text-muted-soft transition-all group-hover:translate-x-0.5 group-hover:text-accent"
                        >
                          →
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        ))}
      </div>

      <Card className="mt-5 border-amber-200 bg-amber-50/60 p-5">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-amber-800">
          Pendiente de la Entrega 2
        </p>
        <ul className="mt-2 flex flex-wrap gap-2">
          {PENDING.map((item) => (
            <li
              key={item}
              className="rounded-full border border-amber-200 bg-white/70 px-2.5 py-1 text-[11px] text-amber-900"
            >
              {item}
            </li>
          ))}
        </ul>
        <p className="mt-3 border-t border-amber-200/70 pt-2 text-[11px] leading-relaxed text-amber-900/75">
          Las 46 restricciones del ERE se implementan en la base con CHECK, UNIQUE,
          FOREIGN KEY, triggers y procedimientos; la interfaz solo captura y muestra
          datos.
        </p>
      </Card>
    </div>
  );
}
