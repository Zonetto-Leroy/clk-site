import { getRedis } from "./redis";

const MIRROR_KEY = "reports:all";
const ACTIONS_KEY = "reports:actions";

export type ReportStatus = "open" | "claimed" | "closed";

/**
 * Miroir en lecture seule des reports FiveM (/report en jeu) — la source de vérité reste le
 * bot CLK-Guardian (SQLite + Discord). Le bot tourne sur un PC, pas joignable publiquement ;
 * ce Redis (même instance Upstash que le reste du site) sert de pont dans les deux sens :
 * le bot y recopie l'état après chaque mutation, le site y pousse les actions demandées
 * depuis l'appli (voir enqueueReportAction) que le bot va chercher et applique lui-même.
 */
export type MirroredReport = {
  id: number;
  uid: string;
  category: string | null;
  categoryLabel: string;
  message: string;
  location: string | null;
  reporterDiscordId: string | null;
  reporterName: string;
  targetName: string | null;
  status: ReportStatus;
  claimedBy: string | null;
  closedBy: string | null;
  createdAt: string;
  updatedAt: string;
};

export async function listReports(): Promise<MirroredReport[]> {
  const redis = getRedis();
  if (!redis) return [];
  const all = (await redis.hgetall<Record<string, MirroredReport>>(MIRROR_KEY)) || {};
  return Object.values(all).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export type ReportAction = "claim" | "reply" | "close";
export const REPORT_ACTIONS: ReportAction[] = ["claim", "reply", "close"];

/** Met une action en file — le bot la dépile et l'applique à son prochain passage (toutes les ~5s). */
export async function enqueueReportAction(input: {
  uid: string;
  action: ReportAction;
  staffDiscordId: string;
  staffName: string;
  message?: string;
}): Promise<boolean> {
  const redis = getRedis();
  if (!redis) return false;
  await redis.rpush(ACTIONS_KEY, input);
  return true;
}
