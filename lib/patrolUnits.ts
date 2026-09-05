import { getRedis } from "./redis";

const KEY = "patrol:units";

export type PatrolDepartment = "LAPD" | "LASD" | "CHP";
export type PatrolStatus = "service" | "busy" | "intervention" | "offline";

export const PATROL_DEPARTMENTS: PatrolDepartment[] = ["LAPD", "LASD", "CHP"];
export const PATROL_STATUSES: PatrolStatus[] = ["service", "busy", "intervention", "offline"];

/** Libellé + code radio réel affiché à côté (10-8, Code 3...) — repris du jargon police US. */
export const PATROL_STATUS_META: Record<PatrolStatus, { label: string; code: string }> = {
  service: { label: "En service", code: "10-8" },
  busy: { label: "Occupé", code: "10-6" },
  intervention: { label: "Intervention", code: "Code 3" },
  offline: { label: "Hors service", code: "10-42" },
};

export type PatrolUnit = {
  id: string;
  callsign: string;
  department: PatrolDepartment;
  members: string;
  sector: string;
  status: PatrolStatus;
  updatedAt: string;
  updatedBy: string;
};

export async function getPatrolUnits(): Promise<PatrolUnit[]> {
  const redis = getRedis();
  if (!redis) return [];
  const all = (await redis.hgetall<Record<string, PatrolUnit>>(KEY)) || {};
  return Object.values(all).sort((a, b) => a.callsign.localeCompare(b.callsign));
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
