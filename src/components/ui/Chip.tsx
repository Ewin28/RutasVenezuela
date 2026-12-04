import { cx } from "@/lib/cx";

export function Chip({
  children,
  selected = false,
  tone = "default",
  className,
}: {
  children: React.ReactNode;
  selected?: boolean;
  tone?: "default" | "warning" | "danger" | "success";
  className?: string;
}) {
  const tones: Record<string, string> = {
    default: "border-line-strong bg-canvas/60 text-ink-soft",
    warning: "border-amber-200 bg-amber-50 text-amber-800",
    danger: "border-rose-200 bg-rose-50 text-rose-700",
    success: "border-emerald-200 bg-emerald-50 text-emerald-700",
  };

  return (
    <span
      className={cx(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium leading-4",
        selected ? "border-accent bg-accent text-white" : tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function ChipGroup<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}) {
  return (
    <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={ariaLabel}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          role="radio"
          aria-checked={value === option}
          onClick={() => onChange(option)}
          className={cx(
            "rounded-full border px-3 py-1 text-[11px] font-medium leading-4 transition-colors",
            value === option
              ? "border-accent bg-accent text-white shadow-sm"
              : "border-line-strong bg-surface text-ink-soft hover:border-accent/40 hover:text-accent",
          )}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

export function MultiChipGroup<T extends string>({
  options,
  values,
  onToggle,
  ariaLabel,
}: {
  options: readonly T[];
  values: readonly string[];
  onToggle: (value: T) => void;
  ariaLabel: string;
}) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={ariaLabel}>
      {options.map((option) => {
        const selected = values.includes(option);
        return (
          <button
            key={option}
            type="button"
            aria-pressed={selected}
            onClick={() => onToggle(option)}
            className={cx(
              "rounded-full border px-3 py-1 text-[11px] font-medium leading-4 transition-colors",
              selected
                ? "border-accent bg-accent text-white shadow-sm"
                : "border-line-strong bg-surface text-ink-soft hover:border-accent/40 hover:text-accent",
            )}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}

const stateTones: Record<string, "default" | "warning" | "danger" | "success"> = {
  disponible: "success",
  activa: "success",
  canjeado: "success",
  resuelta: "success",
  "en restauración": "warning",
  "en mantenimiento": "warning",
  emitido: "warning",
  preliminar: "warning",
  crítico: "danger",
  vencido: "danger",
  cancelado: "danger",
  "cerrado permanentemente": "danger",
  "fuera de servicio": "danger",
  bajo: "default",
  medio: "warning",
};

export function StateChip({ value }: { value: string }) {
  return <Chip tone={stateTones[value.toLowerCase()] ?? "default"}>{value}</Chip>;
}
