import { Button } from "@/components/ui/Button";

export function EstadoCarga({
  cargando, error, aviso, reintentar,
}: { cargando: boolean; error: string; aviso: string; reintentar?: () => void }) {
  return (
    <>
      {cargando && <p className="mb-3 text-sm" role="status">Cargando registros…</p>}
      {error && (
        <div className="mb-3 flex items-center gap-2 rounded-sm border border-rose-200 bg-rose-50 p-2 text-sm text-rose-800">
          <p role="alert">{error}</p>
          {reintentar && <Button variant="secondary" onClick={reintentar}>Reintentar</Button>}
        </div>
      )}
      {aviso && <p className="mb-3 text-sm text-ink" role="status">{aviso}</p>}
    </>
  );
}
