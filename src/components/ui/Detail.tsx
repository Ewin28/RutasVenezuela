export function DetailGrid({
  items,
}: {
  items: Array<{ label: string; value: React.ReactNode }>;
}) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <div key={item.label}>
          <dt className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-soft">
            {item.label}
          </dt>
          <dd className="mt-0.5 text-[12.5px] text-ink-soft">{item.value || "—"}</dd>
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
          ? "text-rose-600 hover:bg-rose-50 hover:text-rose-700"
          : "text-link hover:bg-accent/10 hover:text-accent") +
        " rounded-md px-1.5 py-1 text-[11px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40"
      }
    >
      {children}
    </button>
  );
}
