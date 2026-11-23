export function DetailGrid({
  items,
}: {
  items: Array<{ label: string; value: React.ReactNode }>;
}) {
  return (
    <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <div key={item.label}>
          <dt className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-muted-soft">
            {item.label}
          </dt>
          <dd className="text-[11.5px] text-ink-soft">{item.value || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ActionButton({
  children,
  onClick,
  tone = "default",
  title,
  disabled = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  tone?: "default" | "danger";
  title?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      disabled={disabled}
      className={
        (tone === "danger"
          ? "text-[10.5px] text-rose-600 hover:underline"
          : "text-[10.5px] text-link hover:underline") +
        " disabled:cursor-not-allowed disabled:opacity-40 disabled:no-underline"
      }
    >
      {children}
    </button>
  );
}
