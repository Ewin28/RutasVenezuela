import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { db } from "@/lib/db";
import { cx } from "@/lib/cx";
import {
  claveRutaPublica,
  duracionLegible,
  mapaUrl,
  tonoDe,
} from "@/lib/visitante";
import { claveRuta, getRuta, listRutas } from "@/server/rutas";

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
  const partes = clave.split("~");
  if (partes.length === 3) {
    try {
      const [nombre, municipio, estado] = partes.map((parte) => decodeURIComponent(parte));
      return claveRuta(JSON.stringify([nombre, municipio, estado]));
    } catch {
      return null;
    }
  }

  try {
    return claveRuta(clave);
  } catch {
    return null;
  }
}

export default async function RutaVisitantePage({
  params,
}: {
  params: Promise<{ clave: string }>;
}) {
  const { clave } = await params;
  const partes = parsearClave(clave);
  const ruta = partes ? await getRuta(partes) : null;
  if (!ruta) notFound();

  const tono = tonoDe(ruta.categorias);
  const primerPunto = ruta.itinerario[0]?.nombre;
  const destino = mapaUrl(
    [primerPunto, ruta.municipio, ruta.estado, "Venezuela"].filter(Boolean).join(", "),
  );
  const vias =
    ruta.vias.length > 0
      ? (
          await db.query<{ codigo: string; nombre: string }>(
            "SELECT codigo, nombre FROM via WHERE codigo = ANY($1::text[]) ORDER BY nombre",
            [ruta.vias],
          )
        ).rows
      : [];
  const otras = (await listRutas())
    .filter((otra) => otra.estado === ruta.estado && otra.nombre !== ruta.nombre)
    .slice(0, 3);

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
            Ruta {ruta.tipo.toLowerCase()} · {ruta.municipio}, {ruta.estado}
          </p>
          <h1 className="mt-2 max-w-2xl text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            {ruta.nombre}
          </h1>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {ruta.categorias.map((categoria) => (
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
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <Dato etiqueta="Duración" valor={duracionLegible(ruta.duracionMin)} />
            <Dato etiqueta="Dificultad" valor={ruta.dificultad} />
            <Dato etiqueta="Mejor horario" valor={ruta.mejorHorario} />
            <Dato etiqueta="Paradas" valor={String(ruta.itinerario.length)} />
          </dl>
        </div>
      </section>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="p-5 sm:p-6">
          <h2 className="text-[15px] font-semibold tracking-tight text-ink">Itinerario</h2>
          <p className="mt-0.5 text-[11.5px] text-muted">
            {ruta.itinerario.length} paradas entre hitos y puntos de la ruta.
          </p>

          <ol className="mt-5">
            {ruta.itinerario.map((punto, indice) => (
              <li
                key={`${indice}-${punto.id}`}
                className="relative flex gap-3 pb-5 last:pb-0"
              >
                {indice < ruta.itinerario.length - 1 ? (
                  <span
                    aria-hidden
                    className="absolute left-[13px] top-7 h-[calc(100%-1.5rem)] w-px bg-line"
                  />
                ) : null}
                <span
                  className={cx(
                    "relative z-10 grid size-7 shrink-0 place-items-center rounded-full text-[11px] font-semibold text-white shadow-sm",
                    tono.punto,
                  )}
                >
                  {indice + 1}
                </span>
                <div className="pt-0.5">
                  <p className="text-[13px] font-medium leading-snug text-ink">
                    {punto.nombre}
                  </p>
                  <p className="mt-0.5 text-[10.5px] uppercase tracking-[0.12em] text-muted">
                    {punto.clase}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
              Guías asignados
            </h2>
            {ruta.guias.length > 0 ? (
              <ul className="mt-2.5 flex flex-wrap gap-1.5">
                {ruta.guias.map((guia) => (
                  <li
                    key={guia}
                    className="rounded-full border border-line-strong bg-canvas/60 px-2.5 py-0.5 text-[11px] text-ink-soft"
                  >
                    {guia}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[12px] text-muted">Ruta autoguiada.</p>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
              Vías y preferencias
            </h2>
            <p className="mt-3 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted-soft">
              Vías
            </p>
            {vias.length > 0 ? (
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                {vias.map((via) => (
                  <li
                    key={via.codigo}
                    title={via.codigo}
                    className="rounded-full border border-line-strong bg-canvas/60 px-2.5 py-0.5 text-[11px] text-ink-soft"
                  >
                    {via.nombre}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-[12px] text-muted">Sin vías asociadas.</p>
            )}

            <p className="mt-3 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted-soft">
              Preferencias
            </p>
            {ruta.preferencias.length > 0 ? (
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                {ruta.preferencias.map((preferencia) => (
                  <li
                    key={preferencia}
                    className="rounded-full border border-line-strong bg-canvas/60 px-2.5 py-0.5 text-[11px] text-ink-soft"
                  >
                    {preferencia}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-[12px] text-muted">Sin preferencias declaradas.</p>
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

          {ruta.tipo === "Dinámica" && ruta.creador ? (
            <p className="px-1 text-[11px] leading-relaxed text-muted">
              Ruta creada por {ruta.creador}.
            </p>
          ) : null}
        </div>
      </div>

      {otras.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-[15px] font-semibold tracking-tight text-ink">
            Seguí explorando
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {otras.map((otra) => (
              <Link
                key={otra.id}
                href={`/explorar/rutas/${claveRutaPublica(otra)}`}
                className="group rounded-2xl border border-line bg-surface p-4 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lift"
              >
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted">
                  {otra.municipio}, {otra.estado}
                </p>
                <p className="mt-1 text-[13.5px] font-semibold leading-snug text-ink transition-colors group-hover:text-accent">
                  {otra.nombre}
                </p>
                <p className="mt-1.5 text-[11px] text-muted">
                  {duracionLegible(otra.duracionMin)} · Dificultad{" "}
                  {otra.dificultad.toLowerCase()}
                </p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
