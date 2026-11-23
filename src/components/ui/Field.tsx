import { cx } from "@/lib/cx";

const inputBase =
  "h-8 w-full rounded-sm border border-line-strong bg-surface px-2 text-[12px] text-ink outline-none transition-colors placeholder:text-muted-soft focus:border-ink-soft focus:ring-1 focus:ring-ink-soft/20 disabled:bg-canvas disabled:text-muted";

export function Field({
  label,
  htmlFor,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cx("space-y-1", className)}>
      <label
        htmlFor={htmlFor}
        className="block text-[11px] font-medium text-muted"
      >
        {label}
      </label>
      {children}
    </div>
  );
}

export function TextInput({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(inputBase, className)} {...props} />;
}

export function TextArea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cx(inputBase, "h-auto min-h-[68px] resize-y py-1.5", className)}
      {...props}
    />
  );
}

export function SelectInput({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cx(inputBase, "pr-6", className)} {...props}>
      {children}
    </select>
  );
}

export function Checkbox({
  label,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label
      className={cx(
        "inline-flex cursor-pointer items-center gap-2 text-[12px] text-ink-soft",
        className,
      )}
    >
      <input
        type="checkbox"
        className="size-3.5 rounded-sm border border-line-strong accent-accent"
        {...props}
      />
      {label}
    </label>
  );
}
