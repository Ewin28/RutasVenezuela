import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { cx } from "@/lib/cx";
import { capitalizarDia } from "@/lib/hitos-constantes";
import {
  TONO_OPERATIVO,
  capitalizar,
  claveRutaPublica,
  duracionLegible,
  mapaUrl,
  tonoDe,
} from "@/lib/visitante";
import { decodeHitoClave } from "@/server/hito-key";
import { getHito } from "@/server/hitos";
import { listRutas } from "@/server/rutas";

export const dynamic = "force-dynamic";

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="rounded-xl border border-white/70 bg-white/75 px-3 py-2.5 shadow-sm backdrop-blur">
      <dt className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted">
        {etiqueta}
      </dt>
      <dd className="mt-1 text-[13px] font-medium text-ink">{valor}</dd>
    </div>
  );
}

function parsearClave(clave: string) {
  try {
    return decodeHitoClave(clave);
  } catch {
    return null;
  }
}

export default async function HitoVisitantePage({
  params,
}: {
  params: Promise<{ clave: string }>;
}) {
  const { clave } = await params;
  const partes = parsearClave(clave);
  const hito = partes ? await getHito(partes) : null;
  if (!hito) notFound();

  const tono = tonoDe(hito.categorias);
  const destino = mapaUrl(`${hito.latitud}, ${hito.longitud}`);
  const elevacion =
    hito.elevacion !== null
      ? `${Number(hito.elevacion).toLocaleString("es-VE")} m`
      : "—";

  const claveHito = JSON.stringify([
    hito.nombreHito,
    hito.nombreParroquia,
    hito.nombreMunicipio,
    hito.nombreEstado,
  ]);
  const rutasDelHito = (await listRutas()).filter((ruta) =>
    ruta.itinerario.some(
      (punto) => punto.clase === "Hito" && punto.id === claveHito,
    ),
  );

  return (
    <div>
      <Link
        href="/explorar"
        className="inline-flex items-center gap-1 text-[12px] font-medium text-muted transition-colors hover:text-accent"
      >
        <span aria-hidden>←</span> Volver al catálogo
      </Link>

      <section
        className={cx(
          "relative mt-4 overflow-hidden rounded-3xl border border-line bg-gradient-to-br p-6 shadow-card sm:p-8",
          tono.portada,
        )}
      >
        <div
          aria-hidden
          className="absolute -right-16 -top-20 size-56 rounded-full bg-white/50 blur-3xl"
        />
        <div className="relative">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-accent">
            Hito patrimonial · {hito.nombreMunicipio}, {hito.nombreEstado}
          </p>
          <h1 className="mt-2 max-w-2xl text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            {hito.nombreHito}
          </h1>
          <p className="mt-1 text-[12.5px] text-ink-soft">
            {hito.nombreParroquia} · {hito.nombreMunicipio} · {hito.nombreEstado}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span
              className={cx(
                "rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium",
                TONO_OPERATIVO[hito.estadoOperativo] ??
                  "border-line-strong bg-white/80 text-ink-soft",
              )}
            >
              {capitalizar(hito.estadoOperativo)}
            </span>
            {hito.categorias.map((categoria) => (
              <span
                key={categoria}
                className={cx(
                  "rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium",
                  tonoDe([categoria]).chip,
                )}
              >
                {categoria}
              </span>
            ))}
            {hito.calificacionPromedio !== null ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-white/80 px-2.5 py-0.5 text-[10.5px] font-semibold text-amber-700">
                <span aria-hidden>★</span>
                {hito.calificacionPromedio.toFixed(1)} de 5
              </span>
            ) : null}
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <Dato etiqueta="Acceso" valor={hito.libreAcceso ? "Libre" : "Con costo"} />
            <Dato etiqueta="Elevación" valor={elevacion} />
            <Dato etiqueta="Latitud" valor={hito.latitud} />
            <Dato etiqueta="Longitud" valor={hito.longitud} />
          </dl>
        </div>
      </section>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="p-5 sm:p-6">
          <h2 className="text-[15px] font-semibold tracking-tight text-ink">Horarios</h2>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Días y horas de atención registrados para el hito.
          </p>

          {hito.horarios.length > 0 ? (
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {hito.horarios.map((horario) => (
                <li
                  key={horario.dia}
                  className="flex items-center justify-between rounded-lg border border-line bg-canvas/50 px-3 py-2"
                >
                  <span className="text-[12px] font-medium text-ink">
                    {capitalizarDia(horario.dia)}
                  </span>
                  <span className="text-[11.5px] tabular-nums text-muted">
                    {horario.apertura}–{horario.cierre}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 rounded-lg border border-dashed border-line-strong bg-canvas/40 px-3 py-4 text-[12px] text-muted">
              Sin horario registrado.
            </p>
          )}
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
              Categorías
            </h2>
            {hito.categorias.length > 0 ? (
              <ul className="mt-2.5 flex flex-wrap gap-1.5">
                {hito.categorias.map((categoria) => (
                  <li
                    key={categoria}
                    className={cx(
                      "rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium",
                      tonoDe([categoria]).chip,
                    )}
                  >
                    {categoria}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[12px] text-muted">Sin categorías asignadas.</p>
            )}
          </Card>

          <a
            href={destino}
            target="_blank"
            rel="noreferrer"
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-[12.5px] font-semibold text-white shadow-sm transition-colors hover:bg-accent-soft"
          >
            Cómo llegar
            <span aria-hidden>↗</span>
          </a>
        </div>
      </div>

      {rutasDelHito.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-[15px] font-semibold tracking-tight text-ink">
            Rutas que pasan por aquí
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {rutasDelHito.map((ruta) => (
              <Link
                key={ruta.id}
                href={`/explorar/rutas/${claveRutaPublica(ruta)}`}
                className="group rounded-2xl border border-line bg-surface p-4 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lift"
              >
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted">
                  {ruta.tipo} · {ruta.municipio}
                </p>
                <p className="mt-1 text-[13.5px] font-semibold leading-snug text-ink transition-colors group-hover:text-accent">
                  {ruta.nombre}
                </p>
                <p className="mt-1.5 text-[11px] text-muted">
                  {duracionLegible(ruta.duracionMin)} · {ruta.itinerario.length} paradas
                </p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
