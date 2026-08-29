/** Sessions stockent la date au format "JJ/MM/AAAA" (voir toFrenchDate dans SessionFormFields). */
export function parseFrenchDate(date: string): Date | null {
  const match = date.match(/(\d{1,2})[/.](\d{1,2})[/.](\d{2,4})/);
  if (!match) return null;
  const day = parseInt(match[1], 10);
  const month = parseInt(match[2], 10) - 1;
  const year = parseInt(match[3], 10);
  const parsed = new Date(year, month, day, 23, 59, 59);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Une session reste éditable le jour même ; elle passe "terminée" à partir du lendemain. */
export function isSessionPast(date: string): boolean {
  const parsed = parseFrenchDate(date);
  if (!parsed) return false;
  return parsed.getTime() < Date.now();
}

/** Format attendu par un <input type="date">. */
export function toIsoDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** "JJ/MM/AAAA" (stockage) -> "AAAA-MM-JJ" (pré-remplissage d'un <input type="date">). */
export function frenchDateToIsoInput(frenchDate: string): string {
  const parsed = parseFrenchDate(frenchDate);
  return parsed ? toIsoDateInput(parsed) : "";
}

/** "AAAA-MM-JJ" (<input type="date">) -> "JJ/MM/AAAA" (stockage). */
export function isoDateToFrench(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}
