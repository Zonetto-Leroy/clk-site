import { getRedis } from "./redis";

const KEY = "presence:members";
const ONLINE_WINDOW_MS = 60_000; // considere "en ligne" si vu il y a moins d'1 min

export type PresenceMember = {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  roleName?: string | null;
  roleColor?: string | null;
  lastSeen: string;
};

/** Marque un membre comme actif maintenant (à rappeler périodiquement côté client — voir l'appli desktop). */
export async function heartbeat(member: {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  roleName?: string | null;
  roleColor?: string | null;
}): Promise<void> {
  const redis = getRedis();
  if (!redis) return;

  const entry: PresenceMember = { ...member, lastSeen: new Date().toISOString() };
  await redis.hset(KEY, { [member.id]: entry });
}

/** Liste des membres vus dans la dernière minute ; nettoie au passage les entrées trop vieilles. */
export async function listOnline(): Promise<PresenceMember[]> {
  const redis = getRedis();
  if (!redis) return [];

  const all = (await redis.hgetall<Record<string, PresenceMember>>(KEY)) || {};
  const now = Date.now();
  const online: PresenceMember[] = [];
  const stale: string[] = [];

  for (const [id, entry] of Object.entries(all)) {
    if (now - new Date(entry.lastSeen).getTime() <= ONLINE_WINDOW_MS) {
      online.push(entry);
    } else {
      stale.push(id);
    }
  }

  if (stale.length > 0) await redis.hdel(KEY, ...stale);
  return online.sort((a, b) => a.displayName.localeCompare(b.displayName));
}
