import { Hint } from "@/components/ui/Card";

export function PageHeader({
  title,
  description,
  hint,
}: {
  title: string;
  description?: string;
  hint?: string;
}) {
  return (
    <div className="mb-4">
      <h1 className="text-[15px] font-semibold tracking-tight text-ink">{title}</h1>
      {description ? (
        <p className="mt-0.5 text-[11.5px] text-muted">{description}</p>
      ) : null}
      {hint ? <Hint>{hint}</Hint> : null}
    </div>
  );
}
