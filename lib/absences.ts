import { getRedis } from "./redis";

const ABSENCES_KEY = "staff:absences";

export type Absence = {
  id: string;
  memberId: string;
  memberName: string;
  memberAvatarUrl: string | null;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  reason: string;
  createdAt: string;
};

export async function listAbsences(): Promise<Absence[]> {
  const redis = getRedis();
  if (!redis) return [];
  const all = (await redis.hgetall<Record<string, Absence>>(ABSENCES_KEY)) || {};
  return Object.values(all).sort((a, b) => a.startDate.localeCompare(b.startDate));
}

export async function createAbsence(input: {
  memberId: string;
  memberName: string;
  memberAvatarUrl: string | null;
  startDate: string;
  endDate: string;
  reason: string;
}): Promise<Absence | null> {
  const redis = getRedis();
  if (!redis) return null;
  if (!input.startDate || !input.endDate) return null;

  const absence: Absence = {
    id: crypto.randomUUID(),
    memberId: input.memberId,
    memberName: input.memberName,
    memberAvatarUrl: input.memberAvatarUrl,
    startDate: input.startDate,
    endDate: input.endDate,
    reason: input.reason.trim().slice(0, 300),
    createdAt: new Date().toISOString(),
  };
  await redis.hset(ABSENCES_KEY, { [absence.id]: absence });
  return absence;
}

export async function deleteAbsence(id: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  await redis.hdel(ABSENCES_KEY, id);
}

export function isAbsenceActive(absence: Absence, today: string): boolean {
  return absence.startDate <= today && today <= absence.endDate;
}
