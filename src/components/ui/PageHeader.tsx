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
    <div className="mb-6">
      <h1 className="text-[22px] font-semibold tracking-tight text-ink sm:text-[26px]">
        {title}
      </h1>
      {description ? (
        <p className="mt-1.5 max-w-3xl text-[13px] leading-relaxed text-muted">
          {description}
        </p>
      ) : null}
      {hint ? (
        <p className="mt-3 max-w-3xl border-l-2 border-accent/30 pl-3 text-[11.5px] leading-relaxed text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
