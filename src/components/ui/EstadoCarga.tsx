import { Button } from "@/components/ui/Button";

export function EstadoCarga({
  cargando,
  error,
  aviso,
  reintentar,
}: {
  cargando: boolean;
  error: string;
  aviso: string;
  reintentar?: () => void;
}) {
  return (
    <>
      {cargando && (
        <div
          className="mb-4 flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-[12px] text-muted shadow-card"
          role="status"
        >
          <span
            aria-hidden
            className="size-3.5 animate-spin rounded-full border-2 border-accent/25 border-t-accent"
          />
          Cargando registros…
        </div>
      )}
      {error && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] text-rose-800">
          <p role="alert" className="flex-1">
            {error}
          </p>
          {reintentar && (
            <Button variant="secondary" onClick={reintentar}>
              Reintentar
            </Button>
          )}
        </div>
      )}
      {aviso && (
        <p
          className="mb-4 rounded-lg border border-accent/20 bg-accent/5 px-3 py-2 text-[12px] text-accent"
          role="status"
        >
          {aviso}
        </p>
      )}
    </>
  );
}
