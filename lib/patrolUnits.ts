import { getRedis } from "./redis";
import { DISPATCH_STATUS_IDS, DISPATCH_STATUS_META, type DispatchStatusId } from "./dispatchStatus";

const KEY = "patrol:units";

export type PatrolDepartment = "LAPD" | "LASD" | "CHP" | "DISPATCH" | "AMR";
export const PATROL_DEPARTMENTS: PatrolDepartment[] = ["LAPD", "LASD", "CHP", "DISPATCH", "AMR"];

export type PatrolStatus = DispatchStatusId;
export const PATROL_STATUSES = DISPATCH_STATUS_IDS;
export const PATROL_STATUS_META = DISPATCH_STATUS_META;

export type PatrolUnit = {
  id: string;
  callsign: string;
  department: PatrolDepartment;
  /** IDs Discord des membres affectés (résolus côté client via le roster LEO). */
  members: string[];
  /** Ancienne saisie libre (avant le sélecteur de roster) — affichée en secours tant que
   * l'unité n'a pas été resauvegardée ; disparaît dès la prochaine modification. */
  legacyMembersText?: string;
  sector: string;
  status: PatrolStatus;
  updatedAt: string;
  updatedBy: string;
  /** Note libre du dispatcher (ex: contexte de l'intervention en cours) — éditée depuis /dispatcher. */
  note?: string;
  noteUpdatedAt?: string;
  noteUpdatedBy?: string;
};

export async function getPatrolUnits(): Promise<PatrolUnit[]> {
  const redis = getRedis();
  if (!redis) return [];
  const all = (await redis.hgetall<Record<string, PatrolUnit>>(KEY)) || {};
  return Object.values(all)
    .map((u) => {
      const raw = u as unknown as PatrolUnit & { members: unknown };
      if (!Array.isArray(raw.members)) {
        return { ...u, members: [], legacyMembersText: typeof raw.members === "string" ? raw.members : undefined };
      }
      return u;
    })
    .sort((a, b) => a.callsign.localeCompare(b.callsign));
}

export async function setPatrolUnit(unit: PatrolUnit): Promise<PatrolUnit | null> {
  const redis = getRedis();
  if (!redis) return null;
  await redis.hset(KEY, { [unit.id]: unit });
  return unit;
}

export async function removePatrolUnit(id: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  await redis.hdel(KEY, id);
}
