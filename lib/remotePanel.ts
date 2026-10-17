import { getRedis } from "./redis";

const STATUS_KEY = "panel:bot-status";
const ACTIONS_KEY = "panel:bot-actions";

export type BotStatus = {
  online: boolean;
  label?: string;
  uptime?: number;
  restarts?: number;
};

/**
 * Pont vers le panel (control-panel/server.js) qui tourne sur la machine hebergeant le bot
 * CLK-Guardian en prod (YorkHost) — via le meme Redis Upstash que le reste du site (meme
 * principe que lib/reports.ts pour les reports FiveM). Cette machine n'a pas de port ouvert
 * publiquement : le panel va lui-meme chercher les demandes dans Redis (connexion sortante,
 * toujours autorisee), au lieu que le site l'appelle directement en HTTP entrant.
 */
export async function getRemoteBotStatus(): Promise<BotStatus | null> {
  const redis = getRedis();
  if (!redis) return null;
  return (await redis.get<BotStatus>(STATUS_KEY)) || null;
}

/** Ne fait qu'empiler la demande — le panel distant la depile et l'applique a son prochain passage (~8s). */
export async function restartRemoteBot(): Promise<{ ok: boolean; message: string }> {
  const redis = getRedis();
  if (!redis) return { ok: false, message: "Redis non configuré." };
  try {
    await redis.rpush(ACTIONS_KEY, { type: "restart" });
    return { ok: true, message: "Redémarrage demandé — le bot redémarre sous quelques secondes." };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Erreur Redis." };
  }
}
