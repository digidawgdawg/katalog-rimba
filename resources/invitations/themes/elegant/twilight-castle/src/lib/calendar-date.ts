export function calendarDate(value: string): string {
  if (/^\d{8}T\d{6}Z$/.test(value)) return value;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "") : "";
}
