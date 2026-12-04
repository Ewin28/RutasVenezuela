import { cx } from "@/lib/cx";

type Variant = "primary" | "secondary";

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
};

export function Button({ variant = "primary", className, ...props }: Props) {
  return (
    <button
      className={cx(
        "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-3.5 text-[12.5px] font-medium shadow-sm transition-all active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none",
        variant === "primary"
          ? "border-accent bg-accent text-white hover:border-accent-soft hover:bg-accent-soft"
          : "border-line-strong bg-surface text-ink-soft hover:border-accent/40 hover:text-accent",
        className,
      )}
      {...props}
    />
  );
}
