import { getRedis } from "./redis";
import type { DispatchStatusId } from "./dispatchStatus";

const KEY = "dispatch:assignments";

export type Assignment = {
  unitId: string;
  callsign: string;
  postal: string;
  dispatcherDiscordId: string;
  dispatcherName: string;
  assignedAt: string;
  status: DispatchStatusId;
};

export async function getAssignments(): Promise<Assignment[]> {
  const redis = getRedis();
  if (!redis) return [];
  const all = (await redis.hgetall<Record<string, Assignment>>(KEY)) || {};
  return Object.values(all);
}

export async function setAssignment(assignment: Assignment): Promise<Assignment | null> {
  const redis = getRedis();
  if (!redis) return null;
  await redis.hset(KEY, { [assignment.unitId]: assignment });
  return assignment;
}

export async function clearAssignment(unitId: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  await redis.hdel(KEY, unitId);
}
