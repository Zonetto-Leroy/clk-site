import { getRedis } from "./redis";

const KEY = "bugreports:all";

export type BugStatus = "nouveau" | "en_analyse" | "confirme" | "corrige" | "rejete";

export const BUG_STATUSES: BugStatus[] = ["nouveau", "en_analyse", "confirme", "corrige", "rejete"];
export const BUG_STATUS_LABELS: Record<BugStatus, string> = {
  nouveau: "Nouveau",
  en_analyse: "En analyse",
  confirme: "Confirmé",
  corrige: "Corrigé",
  rejete: "Rejeté",
};

export type BugReport = {
  id: string;
  title: string;
  description: string;
  category: string;
  authorId: string;
  authorName: string;
  authorAvatarUrl: string | null;
  authorRoleName: string | null;
  authorRoleColor: string | null;
  authorTopRolePosition: number | null;
  status: BugStatus;
  createdAt: string;
  updatedAt: string;
};

export async function listBugReports(): Promise<BugReport[]> {
  const redis = getRedis();
  if (!redis) return [];
  const all = (await redis.hgetall<Record<string, BugReport>>(KEY)) || {};
  return Object.values(all).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getBugReport(id: string): Promise<BugReport | null> {
  const redis = getRedis();
  if (!redis) return null;
  return (await redis.hget<BugReport>(KEY, id)) || null;
}

export async function createBugReport(input: {
  title: string;
  description: string;
  category: string;
  authorId: string;
  authorName: string;
  authorAvatarUrl: string | null;
  authorRoleName?: string | null;
  authorRoleColor?: string | null;
  authorTopRolePosition?: number | null;
}): Promise<BugReport | null> {
  const redis = getRedis();
  if (!redis) return null;

  const title = input.title.trim().slice(0, 120);
  const description = input.description.trim().slice(0, 2000);
  if (!title || !description) return null;

  const report: BugReport = {
    id: crypto.randomUUID(),
    title,
    description,
    category: input.category.trim().slice(0, 40) || "Général",
    authorId: input.authorId,
    authorName: input.authorName,
    authorAvatarUrl: input.authorAvatarUrl,
    authorRoleName: input.authorRoleName ?? null,
    authorRoleColor: input.authorRoleColor ?? null,
    authorTopRolePosition: input.authorTopRolePosition ?? null,
    status: "nouveau",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await redis.hset(KEY, { [report.id]: report });
  return report;
}

export async function setBugStatus(id: string, status: BugStatus): Promise<BugReport | null> {
  const redis = getRedis();
  if (!redis) return null;
  const all = (await redis.hgetall<Record<string, BugReport>>(KEY)) || {};
  const report = all[id];
  if (!report) return null;

  report.status = status;
  report.updatedAt = new Date().toISOString();
  await redis.hset(KEY, { [id]: report });
  return report;
}

export async function deleteBugReport(id: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  await redis.hdel(KEY, id);
}
