import { cx } from "@/lib/cx";

type Variant = "primary" | "secondary";

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
};

export function Button({ variant = "primary", className, ...props }: Props) {
  return (
    <button
      className={cx(
        "inline-flex h-8 items-center justify-center gap-1.5 rounded-sm border px-3 text-[12px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45",
        variant === "primary"
          ? "border-accent bg-accent text-white hover:bg-accent-soft"
          : "border-line-strong bg-surface text-ink-soft hover:bg-canvas",
        className,
      )}
      {...props}
    />
  );
}
