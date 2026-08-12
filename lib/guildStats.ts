import { getRedis } from "./redis";

const HISTORY_KEY = "guild:member-history";
const LOOKBACK_TOLERANCE_DAYS = 5; // si le jour exact manque, on prend le snapshot le plus proche dans cette fenêtre

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function daysAgoStr(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

/** Enregistre le nombre de membres du jour (idempotent — écrase juste la valeur du jour). */
export async function recordMemberSnapshot(memberCount: number): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  await redis.hset(HISTORY_KEY, { [todayStr()]: memberCount });
}

/**
 * Delta de membres entre aujourd'hui et il y a `days` jours. Cherche le snapshot le plus
 * proche de la date cible si elle manque (l'historique dépend des visites sur /staff).
 * Retourne null si aucune donnée assez ancienne n'est disponible.
 */
export async function getMemberDelta(currentCount: number, days: number): Promise<number | null> {
  const redis = getRedis();
  if (!redis) return null;

  const history = (await redis.hgetall<Record<string, number>>(HISTORY_KEY)) || {};
  const target = daysAgoStr(days);

  let closestDate: string | null = null;
  let closestDiff = Infinity;
  for (const date of Object.keys(history)) {
    const diff = Math.abs(new Date(date).getTime() - new Date(target).getTime());
    if (diff < closestDiff && diff <= LOOKBACK_TOLERANCE_DAYS * 24 * 60 * 60 * 1000) {
      closestDiff = diff;
      closestDate = date;
    }
  }

  if (!closestDate) return null;
  return currentCount - history[closestDate];
}
