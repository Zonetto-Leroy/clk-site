import { getRedis } from "./redis";

const KEY = "dispatch:calls";

export type EmergencyService = "police" | "ambulance";
export type CallStatus = "pending" | "relayed" | "closed";

/** Appel vocal tRadio (lb-phone ou /911) : l'appelant parle au dispatch dans le panneau tRadio. */
export type RadioCallState = {
  status: "queued" | "accepted" | "ended";
  acceptedBy?: string;
  acceptedAt?: string;
  endedAt?: string;
  endReason?: string;
  /** Aucun dispatcher connecté au panneau tRadio quand l'appel est arrivé. */
  noDispatcher?: boolean;
};

export type Call911 = {
  id: string;
  /** "tradio" : appel vocal relevé par clk-tradio ; absent : appel texte de clk-dispatch. */
  source?: "tradio";
  callerNumber?: string | null;
  radio?: RadioCallState;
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
 * Appels 911 — créés uniquement côté serveur de jeu : clk-dispatch (appel texte du téléphone)
 * et clk-tradio (appel vocal tRadio), dans California Law Keepers\[clk-core]. Le site ne fait
 * que lire et poser les transitions de statut (relayed/closed). Pas d'écriture concurrente sur
 * les mêmes champs : après la création, le jeu ne touche qu'à unitsNotifiedAt (clk-dispatch) et
 * à `radio` (clk-tradio), le site ne touche jamais un appel avant sa création.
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
