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
  /** Secteurs de patrouille annoncés pour cette session (noms réels de LA, voir lib/sectors.ts). */
  secteurs: string[];
  description: string;
  /** Message d'annonce posté sur Discord (pointeur vers le site) — supprimé avec la session. */
  discordMessageId: string | null;
  createdAt: string;
  createdBy: string;
};

/** Le type de session est un champ texte libre renseigné par le staff ; on tolère casse et accents. */
export function isAcademySession(type: string): boolean {
  const normalized = type.trim().toLowerCase().replace(/[eé]/g, "e");
  return normalized === "academie";
}

/** Anciennes sessions en base sans `secteurs` (créées avant cette fonctionnalité). */
function normalize(session: SiteSession): SiteSession {
  return { ...session, secteurs: Array.isArray(session.secteurs) ? session.secteurs : [] };
}

/** Sessions les plus récentes en premier. */
export async function listSessions(): Promise<SiteSession[]> {
  const redis = getRedis();
  if (!redis) return [];
  const all = (await redis.hgetall<Record<string, SiteSession>>(SESSIONS_KEY)) || {};
  return Object.values(all)
    .map(normalize)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getSessionById(id: string): Promise<SiteSession | null> {
  const redis = getRedis();
  if (!redis) return null;
  const session = await redis.hget<SiteSession>(SESSIONS_KEY, id);
  return session ? normalize(session) : null;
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

/** Édite une session existante (interdit côté API une fois la date passée — voir lib/sessionDate.ts). */
export async function updateSession(
  id: string,
  patch: Omit<SiteSession, "id" | "createdAt" | "createdBy" | "discordMessageId">
): Promise<SiteSession | null> {
  const redis = getRedis();
  if (!redis) return null;
  const existing = await redis.hget<SiteSession>(SESSIONS_KEY, id);
  if (!existing) return null;

  const updated: SiteSession = { ...existing, ...patch };
  await redis.hset(SESSIONS_KEY, { [id]: updated });
  return updated;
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
