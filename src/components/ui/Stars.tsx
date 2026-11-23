import { cx } from "@/lib/cx";

export function Stars({
  value,
  max = 5,
  className,
}: {
  value: number;
  max?: number;
  className?: string;
}) {
  const filled = Math.round(value);
  return (
    <span
      className={cx("inline-flex items-center gap-1", className)}
      title={`${value} de ${max}`}
    >
      <span className="tracking-[0.1em] text-[13px] leading-none text-star">
        {"★".repeat(Math.max(0, Math.min(max, filled)))}
        <span className="text-line-strong">
          {"★".repeat(Math.max(0, max - filled))}
        </span>
      </span>
      <span className="text-[11px] text-ink-soft">{value.toFixed(1)}</span>
    </span>
  );
}

export function StarRating({
  value,
  onChange,
  label,
}: {
  value: number;
  onChange: (value: number) => void;
  label: string;
}) {
  return (
    <div className="flex items-center gap-0.5" role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} de 5`}
          onClick={() => onChange(n)}
          className={cx(
            "text-[15px] leading-none transition-colors",
            n <= value ? "text-star" : "text-line-strong hover:text-star/60",
          )}
        >
          ★
        </button>
      ))}
    </div>
  );
}
