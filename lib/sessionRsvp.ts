import { getRedis } from "./redis";

const KEY_PREFIX = "session:rsvp:";

export type SessionRole = "LEO" | "Pompier" | "Civil" | "Dispatch" | "AMR" | "Formateur" | "Assistant" | "Participant";
export type SessionRegion = "Nord" | "Sud";
export type SessionDepartment = "LAPD" | "LASD" | "CHP";
export type RsvpStatus = "present" | "absent";

/** Sud = LAPD (ville de LA) + CHP (autoroutes) ; Nord = LASD (comté) + CHP. */
export const REGION_DEPARTMENTS: Record<SessionRegion, SessionDepartment[]> = {
  Sud: ["LAPD", "CHP"],
  Nord: ["LASD", "CHP"],
};

export const ALL_DEPARTMENTS: SessionDepartment[] = ["LAPD", "LASD", "CHP"];

/** Département principal de la région (celui dont dépend le quota CHP — voir chpCap). */
export function primaryDepartment(region: SessionRegion): "LAPD" | "LASD" {
  return region === "Sud" ? "LAPD" : "LASD";
}

/**
 * CHP est un service d'appoint : son effectif est plafonné à la moitié de celui du
 * département principal de la région (LAPD pour Sud, LASD pour Nord) — 4 LAPD => 2 CHP
 * max, 6 LAPD => 3 CHP max, etc.
 */
export function chpCap(primaryCount: number): number {
  return Math.floor(primaryCount / 2);
}

export type SessionRsvp = {
  userId: string;
  userName: string;
  userAvatarUrl: string | null;
  status: RsvpStatus;
  role: SessionRole | null;
  region: SessionRegion | null;
  department: SessionDepartment | null;
  updatedAt: string;
};

export async function getRsvps(sessionId: string): Promise<SessionRsvp[]> {
  const redis = getRedis();
  if (!redis) return [];
  const all = (await redis.hgetall<Record<string, SessionRsvp>>(`${KEY_PREFIX}${sessionId}`)) || {};
  return Object.values(all);
}

/**
 * Le rôle (LEO / Pompier / Civil) est obligatoire dès qu'on se déclare présent.
 * La région (Nord / Sud) est fixée par l'organisateur à la création de la session
 * (pas un choix du participant) : pour LEO, le département doit correspondre à
 * la région de la session si elle en a une (REGION_DEPARTMENTS), sinon n'importe
 * quel département reste possible (sessions historiques sans région définie).
 */
export async function setRsvp(
  sessionId: string,
  input: {
    userId: string;
    userName: string;
    userAvatarUrl: string | null;
    status: RsvpStatus;
    role: SessionRole | null;
    region: SessionRegion | null;
    department: SessionDepartment | null;
  }
): Promise<SessionRsvp | null> {
  const redis = getRedis();
  if (!redis) return null;
  if (input.status === "present" && !input.role) return null;
  if (input.status === "present" && input.role === "LEO") {
    if (!input.department || !ALL_DEPARTMENTS.includes(input.department)) return null;
    if (input.region && !REGION_DEPARTMENTS[input.region].includes(input.department)) return null;
  }

  const rsvp: SessionRsvp = { ...input, updatedAt: new Date().toISOString() };
  await redis.hset(`${KEY_PREFIX}${sessionId}`, { [input.userId]: rsvp });
  return rsvp;
}

export async function removeRsvp(sessionId: string, userId: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  await redis.hdel(`${KEY_PREFIX}${sessionId}`, userId);
}

/** Supprime tous les RSVP d'une session (appelé quand le staff supprime la session). */
export async function deleteAllRsvps(sessionId: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  await redis.del(`${KEY_PREFIX}${sessionId}`);
}
