export function nextId(prefix: string) {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}${Math.floor(
    Math.random() * 100,
  )
    .toString()
    .padStart(2, "0")}`;
}
