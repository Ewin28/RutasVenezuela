"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cx } from "@/lib/cx";

type Modo = "empleado" | "visitante";

type CuentaDemo = {
  usuario: string;
  etiqueta: string;
  detalle: string;
};

const CUENTAS: Record<Modo, CuentaDemo[]> = {
  empleado: [
    { usuario: "USR-003", etiqueta: "Guía G-001", detalle: "turismo cultural" },
    { usuario: "USR-005", etiqueta: "Comercio", detalle: "J-41001010-1" },
    { usuario: "USR-007", etiqueta: "Institución", detalle: "G-20012345-1" },
  ],
  visitante: [
    { usuario: "USR-001", etiqueta: "María Fernández", detalle: "V-12345678" },
    { usuario: "USR-002", etiqueta: "John Smith", detalle: "P-9988776" },
  ],
};

const CLAVE_DEMO = "demo1234";

export function IngresoForm({
  modoInicial,
  destino,
}: {
  modoInicial: Modo;
  destino: string | null;
}) {
  const router = useRouter();
  const [modo, setModo] = useState<Modo>(modoInicial);
  const [usuario, setUsuario] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [verClave, setVerClave] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  function cambiarModo(siguiente: Modo) {
    if (siguiente === modo) return;
    setModo(siguiente);
    setError(null);
    setContrasena("");
  }

  function usarDemo(cuenta: CuentaDemo) {
    setUsuario(cuenta.usuario);
    setContrasena(CLAVE_DEMO);
    setError(null);
  }

  async function enviar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setEnviando(true);

    try {
      const response = await fetch("/api/sesion", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ modo, usuario, contrasena }),
      });
      const body = await response.json().catch(() => null);

      if (!response.ok) {
        setError(body?.error?.message ?? "No se pudo iniciar sesión.");
        setEnviando(false);
        return;
      }

      router.push(destino ?? (modo === "visitante" ? "/explorar" : "/"));
      router.refresh();
    } catch {
      setError("No se pudo conectar con el servidor. Revisá que la app esté corriendo.");
      setEnviando(false);
    }
  }

  return (
    <div className="w-full">
      <div
        role="tablist"
        aria-label="Tipo de sesión"
        className="grid gap-1.5 rounded-2xl border border-line bg-canvas/70 p-1.5 sm:grid-cols-2"
      >
        {(["empleado", "visitante"] as const).map((opcion) => {
          const activo = modo === opcion;
          return (
            <button
              key={opcion}
              type="button"
              role="tab"
              aria-selected={activo}
              onClick={() => cambiarModo(opcion)}
              className={cx(
                "rounded-xl px-4 py-3 text-left transition-all",
                activo
                  ? "bg-surface shadow-card ring-1 ring-accent/20"
                  : "hover:bg-surface/60",
              )}
            >
              <span
                className={cx(
                  "block text-[13px] font-semibold",
                  activo ? "text-accent" : "text-ink-soft",
                )}
              >
                {opcion === "empleado" ? "Empleado" : "Visitante"}
              </span>
              <span className="mt-0.5 block text-[10.5px] leading-snug text-muted">
                {opcion === "empleado"
                  ? "Backoffice, CRUD y reportes"
                  : "Catálogo de rutas e hitos"}
              </span>
            </button>
          );
        })}
      </div>

      <form onSubmit={enviar} className="mt-5 space-y-4">
        <label className="block">
          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
            Usuario
          </span>
          <input
            name="usuario"
            value={usuario}
            onChange={(event) => setUsuario(event.target.value)}
            autoComplete="username"
            placeholder={modo === "empleado" ? "USR-003" : "USR-001"}
            className="mt-1.5 h-11 w-full rounded-xl border border-line-strong bg-canvas/40 px-3.5 text-[13.5px] text-ink outline-none transition-colors placeholder:text-muted-soft focus:border-accent focus:bg-surface focus:ring-2 focus:ring-accent/15"
          />
        </label>

        <label className="block">
          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
            Contraseña
          </span>
          <span className="relative mt-1.5 block">
            <input
              name="contrasena"
              type={verClave ? "text" : "password"}
              value={contrasena}
              onChange={(event) => setContrasena(event.target.value)}
              autoComplete="current-password"
              placeholder="Tu contraseña"
              className="h-11 w-full rounded-xl border border-line-strong bg-canvas/40 px-3.5 pr-16 text-[13.5px] text-ink outline-none transition-colors placeholder:text-muted-soft focus:border-accent focus:bg-surface focus:ring-2 focus:ring-accent/15"
            />
            <button
              type="button"
              onClick={() => setVerClave((valor) => !valor)}
              aria-pressed={verClave}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted transition-colors hover:text-accent"
            >
              {verClave ? "Ocultar" : "Ver"}
            </button>
          </span>
        </label>

        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[12px] leading-snug text-red-700"
          >
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={enviando}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-60"
        >
          {enviando
            ? "Entrando…"
            : modo === "empleado"
              ? "Entrar al panel"
              : "Explorar el catálogo"}
          <span aria-hidden>→</span>
        </button>
      </form>

      <div className="mt-6 rounded-xl border border-line bg-canvas/60 p-3.5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
          Cuentas de demostración · contraseña{" "}
          <span className="normal-case tracking-normal text-accent">{CLAVE_DEMO}</span>
        </p>
        <ul className="mt-2 grid gap-1.5">
          {CUENTAS[modo].map((cuenta) => (
            <li key={cuenta.usuario}>
              <button
                type="button"
                onClick={() => usarDemo(cuenta)}
                className="flex w-full items-center gap-2 rounded-lg border border-transparent px-2 py-1.5 text-left transition-colors hover:border-line hover:bg-surface"
              >
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent/10 text-[10px] font-semibold text-accent">
                  {cuenta.usuario.slice(-3)}
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-[12px] font-medium text-ink">
                    {cuenta.etiqueta}
                  </span>
                  <span className="block truncate text-[10.5px] text-muted">
                    {cuenta.usuario} · {cuenta.detalle}
                  </span>
                </span>
                <span className="text-[10.5px] font-semibold text-accent">Usar</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
