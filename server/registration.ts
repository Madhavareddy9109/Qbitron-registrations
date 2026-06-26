export function createTicketCode(eventSlug: string, idSeed: number) {
  const prefix = eventSlug.replace(/[^a-z0-9]/gi, "").slice(0, 5).toUpperCase();
  return `QB26-${prefix}-${String(idSeed).padStart(4, "0")}`;
}

export function csvEscape(value: unknown) {
  const text = String(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
}
