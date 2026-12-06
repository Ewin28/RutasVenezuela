"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Hint } from "@/components/ui/Card";
import { Checkbox, Field, SelectInput, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { apiGet, apiSend, describeApiError } from "@/lib/apiClient";
import { MODOS_RUTA, type CatalogosRuta, type Ruta } from "@/lib/rutas";
import { claveRutaPublica } from "@/lib/visitante";

type Punto = { clase: "Hito" | "Parada"; id: string; nombre: string };

export default function CrearRutaPage() {
  const [catalogos, setCatalogos] = useState<CatalogosRuta | null>(null);
  const [misRutas, setMisRutas] = useState<Ruta[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [nombre, setNombre] = useState("");
  const [preferencias, setPreferencias] = useState<string[]>([]);
  const [puntos, setPuntos] = useState<Punto[]>([]);
  const [hitoElegido, setHitoElegido] = useState("");
  const [paradaElegida, setParadaElegida] = useState("");
  const [enviando, setEnviando] = useState(false);

  const cargar = useCallback(async () => {
    try {
      const [cat, mias] = await Promise.all([
        apiGet<{ data: CatalogosRuta }>("/api/rutas/catalogos"),
        apiGet<{ data: Ruta[] }>("/api/rutas/mias"),
      ]);
      setCatalogos(cat.data);
      setMisRutas(mias.data);
      setError(null);
    } catch (err) {
      setError(describeApiError(err));
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  function agregarHito() {
    const hito = catalogos?.hitos.find((opcion) => opcion.id === hitoElegido);
    if (!hito) return;
    if (puntos.some((punto) => punto.clase === "Hito" && punto.id === hito.id)) {
      setError("Ese hito ya está en el itinerario. No se puede repetir (T08).");
      return;
    }
    setPuntos((actual) => [...actual, { clase: "Hito", id: hito.id, nombre: hito.nombre }]);
    setHitoElegido("");
    setError(null);
  }

  function agregarParada() {
    const parada = catalogos?.paradas.find((opcion) => opcion.id === paradaElegida);
    if (!parada) return;
    if (puntos.some((punto) => punto.clase === "Parada" && punto.id === parada.id)) {
      setError("Esa parada ya está en el itinerario. No se puede repetir (T08).");
      return;
    }
    setPuntos((actual) => [
      ...actual,
      { clase: "Parada", id: parada.id, nombre: parada.nombre },
    ]);
    setParadaElegida("");
    setError(null);
  }

  function mover(indice: number, destino: number) {
    if (destino < 0 || destino >= puntos.length) return;
    const copia = [...puntos];
    [copia[indice], copia[destino]] = [copia[destino], copia[indice]];
    setPuntos(copia);
  }

  function quitar(indice: number) {
    setPuntos((actual) => actual.filter((_, i) => i !== indice));
  }

  async function crear(event: React.FormEvent) {
    event.preventDefault();
    setMensaje(null);
    if (!nombre.trim() || puntos.length < 2) {
      setError("Poné un nombre y elegí al menos dos puntos para el recorrido.");
      return;
    }
    setEnviando(true);
    try {
      const { data } = await apiSend<{ data: Ruta }>("/api/rutas/mias", "POST", {
        nombre: nombre.trim(),
        preferencias,
        itinerario: puntos.map((punto) => ({ clase: punto.clase, id: punto.id })),
      });
      setNombre("");
      setPreferencias([]);
      setPuntos([]);
      setError(null);
      setMensaje(`Creaste la ruta "${data.nombre}". Ya aparece en el catálogo.`);
      await cargar();
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Crear mi ruta"
        description="Armá tu propio recorrido: elegí hitos y paradas en el orden que quieras y marcá cómo preferís moverte."
        hint="La ruta queda guardada como ruta dinámica a tu nombre. El territorio de origen, las categorías y las vías se derivan de los puntos que elijas."
      />

      {error ? (
        <Card className="border-rose-200 bg-rose-50/70 p-4 text-[12.5px] text-rose-900">
          {error}
        </Card>
      ) : null}
      {mensaje ? (
        <Card className="border-emerald-200 bg-emerald-50/70 p-4 text-[12.5px] text-emerald-900">
          {mensaje}
        </Card>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
        <Card className="h-fit p-5">
          <form onSubmit={crear} className="space-y-3">
            <Field label="Nombre de la ruta" htmlFor="ruta-nombre">
              <TextInput
                id="ruta-nombre"
                value={nombre}
                onChange={(event) => setNombre(event.target.value)}
                placeholder="Mi recorrido por el centro"
              />
            </Field>

            <Field label="Agregar hito" htmlFor="ruta-hito">
              <div className="flex gap-2">
                <SelectInput
                  id="ruta-hito"
                  value={hitoElegido}
                  onChange={(event) => setHitoElegido(event.target.value)}
                >
                  <option value="">Seleccione…</option>
                  {(catalogos?.hitos ?? []).map((hito) => (
                    <option key={hito.id} value={hito.id}>
                      {hito.nombre}
                    </option>
                  ))}
                </SelectInput>
                <Button type="button" variant="secondary" onClick={agregarHito}>
                  Agregar
                </Button>
              </div>
            </Field>

            <Field label="Agregar parada de transporte" htmlFor="ruta-parada">
              <div className="flex gap-2">
                <SelectInput
                  id="ruta-parada"
                  value={paradaElegida}
                  onChange={(event) => setParadaElegida(event.target.value)}
                >
                  <option value="">Seleccione…</option>
                  {(catalogos?.paradas ?? []).map((parada) => (
                    <option key={parada.id} value={parada.id}>
                      {parada.nombre}
                    </option>
                  ))}
                </SelectInput>
                <Button type="button" variant="secondary" onClick={agregarParada}>
                  Agregar
                </Button>
              </div>
            </Field>

            <Field label="Cómo preferís moverte">
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                {MODOS_RUTA.map((modo) => (
                  <Checkbox
                    key={modo}
                    label={modo}
                    checked={preferencias.includes(modo)}
                    onChange={(event) =>
                      setPreferencias((actual) =>
                        event.target.checked
                          ? [...actual, modo]
                          : actual.filter((valor) => valor !== modo),
                      )
                    }
                  />
                ))}
              </div>
            </Field>

            <Button type="submit" disabled={enviando}>
              {enviando ? "Guardando…" : "Crear mi ruta"}
            </Button>
            <Hint>
              El recorrido necesita al menos dos puntos y las vías que se deriven tienen que
              admitir alguna de las preferencias que marques.
            </Hint>
          </form>
        </Card>

        <div className="space-y-5">
          <Card className="p-5">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
              Itinerario ({puntos.length})
            </p>
            {puntos.length === 0 ? (
              <p className="mt-3 text-[12.5px] text-muted">
                Todavía no agregaste puntos.
              </p>
            ) : (
              <ol className="mt-3 space-y-2">
                {puntos.map((punto, indice) => (
                  <li
                    key={`${punto.clase}-${punto.id}-${indice}`}
                    className="flex items-center gap-2 rounded-lg border border-line bg-canvas/60 px-3 py-2 text-[12.5px]"
                  >
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent/10 text-[11px] font-semibold text-accent">
                      {indice + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-ink">{punto.nombre}</span>
                      <span className="block text-[10.5px] uppercase tracking-[0.12em] text-muted">
                        {punto.clase}
                      </span>
                    </span>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => mover(indice, indice - 1)}
                      disabled={indice === 0}
                    >
                      ↑
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => mover(indice, indice + 1)}
                      disabled={indice === puntos.length - 1}
                    >
                      ↓
                    </Button>
                    <Button type="button" variant="secondary" onClick={() => quitar(indice)}>
                      Quitar
                    </Button>
                  </li>
                ))}
              </ol>
            )}
          </Card>

          <Card className="p-5">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
              Mis rutas ({misRutas.length})
            </p>
            {misRutas.length === 0 ? (
              <p className="mt-3 text-[12.5px] text-muted">
                Todavía no creaste ninguna ruta.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {misRutas.map((ruta) => (
                  <li
                    key={ruta.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2 text-[12.5px]"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-ink">
                        {ruta.nombre}
                      </span>
                      <span className="block text-[11px] text-muted">
                        {ruta.municipio}, {ruta.estado} · {ruta.itinerario.length} puntos
                      </span>
                    </span>
                    <Link
                      href={`/explorar/rutas/${claveRutaPublica(ruta)}`}
                      className="shrink-0 rounded-full border border-line-strong px-3 py-1 text-[11.5px] font-medium text-ink-soft transition-colors hover:border-accent/40 hover:text-accent"
                    >
                      Ver ficha
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
