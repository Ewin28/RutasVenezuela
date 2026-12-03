"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Card, Panel } from "@/components/ui/Card";
import { StateChip } from "@/components/ui/Chip";
import { EstadoCarga } from "@/components/ui/EstadoCarga";
import { Field, TextArea } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { apiSend, describeApiError } from "@/lib/apiClient";
import type { ResultadoVerificacion } from "@/lib/comercial";

const mensajes: Record<ResultadoVerificacion["estado"], string> = {
  Emitido: "La credencial está emitida. El canje se realiza en la fecha y el horario autorizados.",
  Canjeado: "La credencial ya se utilizó.",
  Cancelado: "La credencial está cancelada.",
  Vencido: "La fecha programada para la visita ya pasó.",
  "Formato inválido": "Pega el código firmado completo que se entregó al emitir la credencial.",
  "Firma inválida": "No se pudo comprobar la firma de este código.",
  "No encontrada": "La emisión ya no figura en el registro.",
};

export default function VerificadorPage() {
  const [token, setToken] = useState("");
  const [estado, setEstado] = useState<ResultadoVerificacion["estado"]>();
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  async function verificar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (cargando) return;
    setEstado(undefined);
    setError("");
    setCargando(true);
    try {
      const { data } = await apiSend<{ data: ResultadoVerificacion }>("/api/credenciales/verificar", "POST", { token });
      setEstado(data.estado);
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setCargando(false);
    }
  }

  return (
    <>
      <PageHeader title="Verificar credencial" description="Consulta el estado de un pase con su código firmado." />
      <Card className="max-w-xl p-4">
        <Panel label="Código del pase">
          <form className="space-y-3" onSubmit={verificar}>
            <Field label="Código firmado" htmlFor="codigo-firmado">
              <TextArea id="codigo-firmado" required rows={3} maxLength={160}
                autoComplete="off" spellCheck={false} value={token} disabled={cargando}
                onChange={(event) => { setToken(event.target.value); setEstado(undefined); setError(""); }} />
            </Field>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={cargando || !token.trim()}>Verificar</Button>
              <Link href="/comercial/credenciales" className="text-xs text-link hover:underline">Volver a Credenciales</Link>
            </div>
          </form>
        </Panel>
        <div className="mt-3">
          <EstadoCarga cargando={cargando} error={error} aviso="" />
          {estado && (
            <div className="rounded-sm border border-line p-3" role="status">
              <StateChip value={estado} />
              <p className="mt-2 text-xs text-ink-soft">{mensajes[estado]}</p>
            </div>
          )}
        </div>
      </Card>
    </>
  );
}
