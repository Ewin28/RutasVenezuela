import { cx } from "@/lib/cx";

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cx("rounded-xl border border-line bg-surface shadow-card", className)}
    >
      {children}
    </section>
  );
}

export function Panel({
  label,
  className,
  children,
}: {
  label?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cx("rounded-xl border border-line bg-canvas/50 p-4", className)}>
      {label ? (
        <p className="mb-3 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
          {label}
        </p>
      ) : null}
      {children}
    </div>
  );
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
      {children}
    </p>
  );
}

export function Hint({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-2 text-[11px] leading-relaxed text-muted-soft">{children}</p>
  );
}
