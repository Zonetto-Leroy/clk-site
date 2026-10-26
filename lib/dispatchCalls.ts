import { getRedis } from "./redis";

const KEY = "dispatch:calls";

export type EmergencyService = "police" | "ambulance";
export type CallStatus = "pending" | "relayed" | "closed";

export type Call911 = {
  id: string;
  service: EmergencyService;
  message: string;
  locationLabel: string;
  x: number;
  y: number;
  z: number;
  callerDiscordId: string | null;
  callerName: string;
  status: CallStatus;
  createdAt: string;
  relayedAt?: string;
  relayedBy?: string;
  relayedToUnitId?: string | null;
  unitsNotifiedAt?: string;
  closedAt?: string;
  closedBy?: string;
};

/**
 * Appels 911 — créés uniquement côté serveur de jeu (clk-dispatch, voir
 * California Law Keepers\[clk-core]\clk-dispatch\server\main.lua), le site ne fait que lire
 * et poser les transitions de statut (relayed/closed). Pas d'écriture concurrente sur les
 * mêmes champs : clk-dispatch ne touche jamais un appel après sa création (sauf
 * unitsNotifiedAt), le site ne touche jamais un appel avant sa création.
 */
export async function getCalls(): Promise<Call911[]> {
  const redis = getRedis();
  if (!redis) return [];
  const all = (await redis.hgetall<Record<string, Call911>>(KEY)) || {};
  return Object.values(all).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function relayCall(
  id: string,
  patch: { unitId: string | null; dispatcherName: string }
): Promise<Call911 | null> {
  const redis = getRedis();
  if (!redis) return null;
  const existing = await redis.hget<Call911>(KEY, id);
  if (!existing) return null;

  const updated: Call911 = {
    ...existing,
    status: "relayed",
    relayedAt: new Date().toISOString(),
    relayedBy: patch.dispatcherName,
    relayedToUnitId: patch.unitId,
  };
  await redis.hset(KEY, { [id]: updated });
  return updated;
}

export async function closeCall(id: string, dispatcherName: string): Promise<Call911 | null> {
  const redis = getRedis();
  if (!redis) return null;
  const existing = await redis.hget<Call911>(KEY, id);
  if (!existing) return null;

  const updated: Call911 = {
    ...existing,
    status: "closed",
    closedAt: new Date().toISOString(),
    closedBy: dispatcherName,
  };
  await redis.hset(KEY, { [id]: updated });
  return updated;
}
