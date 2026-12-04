"use client";

import Link from "next/link";
import { useState } from "react";
import { cx } from "@/lib/cx";
import type { Ruta } from "@/lib/rutas";
import type { HitoDto } from "@/server/hitos";
import {
  TONO_OPERATIVO,
  capitalizar,
  claveRutaPublica,
  duracionLegible,
  normalizar,
  tonoDe,
} from "@/lib/visitante";

type Vista = "todo" | "rutas" | "hitos";

const DIFICULTADES = ["Baja", "Media", "Alta"] as const;

function IconoBuscar({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function Pildora({
  activa,
  onClick,
  children,
}: {
  activa: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={activa}
      onClick={onClick}
      className={cx(
        "rounded-full border px-3 py-1 text-[11.5px] font-medium transition-colors",
        activa
          ? "border-accent bg-accent text-white shadow-sm"
          : "border-line-strong bg-surface text-ink-soft hover:border-accent/40 hover:text-accent",
      )}
    >
      {children}
    </button>
  );
}

function GrupoFiltro({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-20 shrink-0 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-soft">
        {label}
      </span>
      {children}
    </div>
  );
}

function TarjetaRuta({ ruta }: { ruta: Ruta }) {
  const tono = tonoDe(ruta.categorias);
  return (
    <Link
      href={`/explorar/rutas/${claveRutaPublica(ruta)}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lift"
    >
      <div className={cx("relative h-24 bg-gradient-to-br", tono.portada)}>
        <span
          aria-hidden
          className="absolute -right-8 -top-10 size-28 rounded-full bg-white/50 blur-xl"
        />
        <span className="absolute left-4 top-4 inline-flex items-center rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft shadow-sm">
          {ruta.tipo}
        </span>
        <span className="absolute bottom-3 left-4 inline-flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.14em] text-ink-soft/80">
          <span className={cx("size-1.5 rounded-full", tono.punto)} />
          {ruta.estado}
        </span>
        <span className="absolute bottom-3 right-4 text-[11px] font-semibold text-ink-soft/70">
          {duracionLegible(ruta.duracionMin)}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-[15px] font-semibold leading-snug tracking-tight text-ink transition-colors group-hover:text-accent">
          {ruta.nombre}
        </h3>
        <p className="mt-0.5 text-[11.5px] text-muted">
          {ruta.municipio}, {ruta.estado}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {ruta.categorias.map((categoria) => (
            <span
              key={categoria}
              className={cx(
                "rounded-full border px-2 py-0.5 text-[10px] font-medium",
                tonoDe([categoria]).chip,
              )}
            >
              {categoria}
            </span>
          ))}
        </div>
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3 text-[11px] text-muted">
          <span>Dificultad {ruta.dificultad.toLowerCase()}</span>
          <span className="font-medium text-accent transition-transform group-hover:translate-x-0.5">
            Ver ruta →
          </span>
        </div>
      </div>
    </Link>
  );
}

function TarjetaHito({ hito }: { hito: HitoDto }) {
  const tono = tonoDe(hito.categorias);
  return (
    <Link
      href={`/explorar/hitos/${hito.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lift"
    >
      <div className={cx("relative h-24 bg-gradient-to-br", tono.portada)}>
        <span
          aria-hidden
          className="absolute -right-8 -top-10 size-28 rounded-full bg-white/50 blur-xl"
        />
        <span
          className={cx(
            "absolute left-4 top-4 inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-medium shadow-sm",
            TONO_OPERATIVO[hito.estadoOperativo] ??
              "border-line-strong bg-white/85 text-ink-soft",
          )}
        >
          {capitalizar(hito.estadoOperativo)}
        </span>
        {hito.calificacionPromedio !== null ? (
          <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-white/85 px-2 py-0.5 text-[10.5px] font-semibold text-amber-700 shadow-sm">
            <span aria-hidden>★</span>
            {hito.calificacionPromedio.toFixed(1)}
          </span>
        ) : null}
        <span className="absolute bottom-3 left-4 text-[10.5px] font-medium uppercase tracking-[0.14em] text-ink-soft/80">
          {hito.nombreParroquia}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-[15px] font-semibold leading-snug tracking-tight text-ink transition-colors group-hover:text-accent">
          {hito.nombreHito}
        </h3>
        <p className="mt-0.5 text-[11.5px] text-muted">
          {hito.nombreMunicipio}, {hito.nombreEstado}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {hito.categorias.map((categoria) => (
            <span
              key={categoria}
              className={cx(
                "rounded-full border px-2 py-0.5 text-[10px] font-medium",
                tonoDe([categoria]).chip,
              )}
            >
              {categoria}
            </span>
          ))}
        </div>
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3 text-[11px] text-muted">
          <span>{hito.libreAcceso ? "Acceso libre" : "Entrada con costo"}</span>
          <span className="font-medium text-accent transition-transform group-hover:translate-x-0.5">
            Ver ficha →
          </span>
        </div>
      </div>
    </Link>
  );
}

export function ExplorarCatalogo({ rutas, hitos }: { rutas: Ruta[]; hitos: HitoDto[] }) {
  const [vista, setVista] = useState<Vista>("todo");
  const [q, setQ] = useState("");
  const [categoria, setCategoria] = useState<string | null>(null);
  const [zona, setZona] = useState<string | null>(null);
  const [dificultad, setDificultad] = useState<string | null>(null);

  const categorias = [
    ...new Set([
      ...rutas.flatMap((ruta) => ruta.categorias),
      ...hitos.flatMap((hito) => hito.categorias),
    ]),
  ].sort((a, b) => a.localeCompare(b, "es"));

  const zonas = [
    ...new Set([
      ...rutas.map((ruta) => ruta.estado),
      ...hitos.map((hito) => hito.nombreEstado),
    ]),
  ].sort((a, b) => a.localeCompare(b, "es"));

  const consulta = normalizar(q);
  const coincide = (textos: string[]) =>
    consulta === "" || textos.some((texto) => normalizar(texto).includes(consulta));

  const rutasFiltradas = rutas.filter(
    (ruta) =>
      coincide([ruta.nombre, ruta.municipio, ruta.estado, ...ruta.categorias]) &&
      (categoria === null || ruta.categorias.includes(categoria)) &&
      (zona === null || ruta.estado === zona) &&
      (dificultad === null || ruta.dificultad === dificultad),
  );

  const hitosFiltrados = hitos.filter(
    (hito) =>
      coincide([
        hito.nombreHito,
        hito.nombreParroquia,
        hito.nombreMunicipio,
        hito.nombreEstado,
        ...hito.categorias,
      ]) &&
      (categoria === null || hito.categorias.includes(categoria)) &&
      (zona === null || hito.nombreEstado === zona),
  );

  const total =
    (vista === "hitos" ? 0 : rutasFiltradas.length) +
    (vista === "rutas" ? 0 : hitosFiltrados.length);

  const hayFiltros = q !== "" || categoria !== null || zona !== null || dificultad !== null;

  function cambiarVista(nueva: Vista) {
    setVista(nueva);
    if (nueva === "hitos") setDificultad(null);
  }

  function limpiar() {
    setQ("");
    setCategoria(null);
    setZona(null);
    setDificultad(null);
  }

  return (
    <div>
      <section className="relative overflow-hidden rounded-3xl border border-line bg-[linear-gradient(135deg,#f8f4e9_0%,#eaf3ee_55%,#dcece5_100%)] px-6 py-8 shadow-card sm:px-10 sm:py-12">
        <div
          aria-hidden
          className="absolute -right-16 -top-20 size-64 rounded-full bg-amber-300/30 blur-3xl"
        />
        <div
          aria-hidden
          className="absolute -bottom-24 right-32 size-64 rounded-full bg-accent/10 blur-3xl"
        />
        <div className="relative max-w-2xl">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-accent">
            Turismo y cultura en Venezuela
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Descubrí rutas, hitos y experiencias
          </h1>
          <p className="mt-3 text-[13.5px] leading-relaxed text-ink-soft">
            El catálogo público del sistema: los mismos recorridos y el mismo patrimonio que
            administra el equipo, contados para quien quiere visitarlos.
          </p>
          <div className="relative mt-6 max-w-xl">
            <IconoBuscar className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={q}
              onChange={(evento) => setQ(evento.target.value)}
              placeholder="Buscar por nombre, zona o categoría…"
              aria-label="Buscar rutas e hitos"
              className="h-12 w-full rounded-xl border border-white bg-white/95 pl-11 pr-4 text-[13.5px] text-ink shadow-lift outline-none transition placeholder:text-muted-soft focus:border-accent focus:ring-4 focus:ring-accent/10"
            />
          </div>
          <p className="mt-3 text-[11px] text-muted">
            {rutas.length} rutas y {hitos.length} hitos publicados
          </p>
        </div>
      </section>

      <div className="mt-6 space-y-3 rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Pildora activa={vista === "todo"} onClick={() => cambiarVista("todo")}>
            Todo
          </Pildora>
          <Pildora activa={vista === "rutas"} onClick={() => cambiarVista("rutas")}>
            Rutas
            <span className="ml-1 text-[10px] opacity-70">{rutas.length}</span>
          </Pildora>
          <Pildora activa={vista === "hitos"} onClick={() => cambiarVista("hitos")}>
            Hitos
            <span className="ml-1 text-[10px] opacity-70">{hitos.length}</span>
          </Pildora>
          <span className="ml-auto text-[11.5px] text-muted">{total} resultados</span>
        </div>

        <div className="h-px bg-line" />

        <GrupoFiltro label="Categoría">
          <Pildora activa={categoria === null} onClick={() => setCategoria(null)}>
            Todas
          </Pildora>
          {categorias.map((nombre) => (
            <Pildora
              key={nombre}
              activa={categoria === nombre}
              onClick={() => setCategoria(nombre)}
            >
              {nombre}
            </Pildora>
          ))}
        </GrupoFiltro>

        <GrupoFiltro label="Estado">
          <Pildora activa={zona === null} onClick={() => setZona(null)}>
            Todos
          </Pildora>
          {zonas.map((nombre) => (
            <Pildora key={nombre} activa={zona === nombre} onClick={() => setZona(nombre)}>
              {nombre}
            </Pildora>
          ))}
        </GrupoFiltro>

        {vista !== "hitos" ? (
          <GrupoFiltro label="Dificultad">
            <Pildora activa={dificultad === null} onClick={() => setDificultad(null)}>
              Todas
            </Pildora>
            {DIFICULTADES.map((nombre) => (
              <Pildora
                key={nombre}
                activa={dificultad === nombre}
                onClick={() => setDificultad(nombre)}
              >
                {nombre}
              </Pildora>
            ))}
          </GrupoFiltro>
        ) : null}

        {hayFiltros ? (
          <div className="flex justify-end border-t border-line pt-3">
            <button
              type="button"
              onClick={limpiar}
              className="text-[11.5px] font-medium text-accent hover:underline"
            >
              Limpiar filtros
            </button>
          </div>
        ) : null}
      </div>

      {total === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-line-strong bg-surface/60 px-6 py-12 text-center">
          <p className="text-[14px] font-semibold text-ink">No encontramos coincidencias</p>
          <p className="mt-1 text-[12px] text-muted">
            Probá con otra palabra o quitá los filtros.
          </p>
          <button
            type="button"
            onClick={limpiar}
            className="mt-4 inline-flex h-9 items-center rounded-lg bg-accent px-4 text-[12px] font-medium text-white transition-colors hover:bg-accent-soft"
          >
            Limpiar filtros
          </button>
        </div>
      ) : null}

      {vista !== "hitos" && rutasFiltradas.length > 0 ? (
        <section id="rutas" className="mt-8 scroll-mt-24">
          <div className="flex items-end justify-between gap-3">
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">Rutas</h2>
            <p className="text-[11.5px] text-muted">
              {rutasFiltradas.length} recorridos
            </p>
          </div>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {rutasFiltradas.map((ruta) => (
              <TarjetaRuta key={ruta.id} ruta={ruta} />
            ))}
          </div>
        </section>
      ) : null}

      {vista !== "rutas" && hitosFiltrados.length > 0 ? (
        <section id="hitos" className="mt-8 scroll-mt-24">
          <div className="flex items-end justify-between gap-3">
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">Hitos</h2>
            <p className="text-[11.5px] text-muted">{hitosFiltrados.length} lugares</p>
          </div>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {hitosFiltrados.map((hito) => (
              <TarjetaHito key={hito.id} hito={hito} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
