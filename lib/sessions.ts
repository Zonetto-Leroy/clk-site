import { getRedis } from "./redis";
import type { SessionRegion } from "./sessionRsvp";

const SESSIONS_KEY = "sessions:list";

export type SiteSession = {
  id: string;
  title: string;
  date: string;
  heure: string;
  organisateur: string;
  serveur: string;
  type: string;
  region: SessionRegion;
  description: string;
  /** Message d'annonce posté sur Discord (pointeur vers le site) — supprimé avec la session. */
  discordMessageId: string | null;
  createdAt: string;
  createdBy: string;
};

/** Sessions les plus récentes en premier. */
export async function listSessions(): Promise<SiteSession[]> {
  const redis = getRedis();
  if (!redis) return [];
  const all = (await redis.hgetall<Record<string, SiteSession>>(SESSIONS_KEY)) || {};
  return Object.values(all).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getSessionById(id: string): Promise<SiteSession | null> {
  const redis = getRedis();
  if (!redis) return null;
  return (await redis.hget<SiteSession>(SESSIONS_KEY, id)) ?? null;
}

export async function createSession(input: Omit<SiteSession, "id" | "createdAt">): Promise<SiteSession | null> {
  const redis = getRedis();
  if (!redis) return null;

  const session: SiteSession = {
    ...input,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  await redis.hset(SESSIONS_KEY, { [session.id]: session });
  return session;
}

/** Renseigne l'ID du message d'annonce Discord après coup (posté une fois la session déjà créée). */
export async function setSessionDiscordMessageId(id: string, discordMessageId: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  const existing = await redis.hget<SiteSession>(SESSIONS_KEY, id);
  if (!existing) return;
  await redis.hset(SESSIONS_KEY, { [id]: { ...existing, discordMessageId } });
}

export async function deleteSession(id: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  await redis.hdel(SESSIONS_KEY, id);
}
