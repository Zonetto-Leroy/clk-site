/** "3j 2h 15min" — pour uptime/durées, en français, jamais "hrs"/"mins" comme txAdmin. */
export function formatDurationMs(ms: number): string {
  const totalMinutes = Math.floor(ms / 60_000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  const parts: string[] = [];
  if (days > 0) parts.push(`${days}j`);
  if (days > 0 || hours > 0) parts.push(`${hours}h`);
  parts.push(`${minutes}min`);
  return parts.join(" ");
}

/** "dans 3j 2h 15min" — pour un évènement futur (ex: prochain redémarrage). */
export function formatRelativeFuture(ms: number): string {
  return `dans ${formatDurationMs(ms)}`;
}
