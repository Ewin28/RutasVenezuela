export function formatDate(iso: string) {
  if (!iso) return "—";
  const [year, month, day] = iso.split("-");
  if (!year || !month || !day) return iso;
  return `${day}/${month}/${year}`;
}

export function formatBs(amount: number) {
  return `Bs ${amount.toLocaleString("es-VE")}`;
}

export function formatNumber(value: number) {
  return value.toLocaleString("es-VE");
}
