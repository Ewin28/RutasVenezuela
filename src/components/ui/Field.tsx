import { cx } from "@/lib/cx";

const inputBase =
  "h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-[12.5px] text-ink shadow-sm outline-none transition-colors placeholder:text-muted-soft focus:border-accent focus:ring-2 focus:ring-accent/15 disabled:bg-canvas disabled:text-muted";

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
        className="block text-[11.5px] font-medium text-ink-soft"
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
      className={cx(inputBase, "h-auto min-h-[76px] resize-y py-2", className)}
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
    <select className={cx(inputBase, "pr-8", className)} {...props}>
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
        "inline-flex cursor-pointer items-center gap-2 text-[12.5px] text-ink-soft",
        className,
      )}
    >
      <input
        type="checkbox"
        className="size-4 rounded border border-line-strong accent-accent"
        {...props}
      />
      {label}
    </label>
  );
}
