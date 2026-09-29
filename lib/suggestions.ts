import { getRedis } from "./redis";

const KEY = "suggestions:all";

export type SuggestionStatus = "nouveau" | "en_cours" | "acceptee" | "refusee";

export const SUGGESTION_STATUSES: SuggestionStatus[] = ["nouveau", "en_cours", "acceptee", "refusee"];
export const SUGGESTION_STATUS_LABELS: Record<SuggestionStatus, string> = {
  nouveau: "Nouveau",
  en_cours: "En cours",
  acceptee: "Acceptée",
  refusee: "Refusée",
};

export type Suggestion = {
  id: string;
  title: string;
  description: string;
  category: string;
  authorId: string;
  authorName: string;
  authorAvatarUrl: string | null;
  /** Rôle le plus haut de l'auteur au moment de la création — sert à appliquer la même règle
   * de hiérarchie que Discord pour la modération (voir lib/auth.ts canModerate). */
  authorRoleName: string | null;
  authorRoleColor: string | null;
  authorTopRolePosition: number | null;
  status: SuggestionStatus;
  upvotes: string[];
  downvotes: string[];
  createdAt: string;
  updatedAt: string;
};

export async function listSuggestions(): Promise<Suggestion[]> {
  const redis = getRedis();
  if (!redis) return [];
  const all = (await redis.hgetall<Record<string, Suggestion>>(KEY)) || {};
  return Object.values(all).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getSuggestion(id: string): Promise<Suggestion | null> {
  const redis = getRedis();
  if (!redis) return null;
  return (await redis.hget<Suggestion>(KEY, id)) || null;
}

export async function createSuggestion(input: {
  title: string;
  description: string;
  category: string;
  authorId: string;
  authorName: string;
  authorAvatarUrl: string | null;
  authorRoleName?: string | null;
  authorRoleColor?: string | null;
  authorTopRolePosition?: number | null;
}): Promise<Suggestion | null> {
  const redis = getRedis();
  if (!redis) return null;

  const title = input.title.trim().slice(0, 120);
  const description = input.description.trim().slice(0, 2000);
  if (!title || !description) return null;

  const suggestion: Suggestion = {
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
    upvotes: [],
    downvotes: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await redis.hset(KEY, { [suggestion.id]: suggestion });
  return suggestion;
}

export async function voteSuggestion(id: string, userId: string, direction: "up" | "down"): Promise<Suggestion | null> {
  const redis = getRedis();
  if (!redis) return null;
  const all = (await redis.hgetall<Record<string, Suggestion>>(KEY)) || {};
  const suggestion = all[id];
  if (!suggestion) return null;

  suggestion.upvotes = suggestion.upvotes.filter((u) => u !== userId);
  suggestion.downvotes = suggestion.downvotes.filter((u) => u !== userId);
  if (direction === "up") suggestion.upvotes.push(userId);
  else suggestion.downvotes.push(userId);

  await redis.hset(KEY, { [id]: suggestion });
  return suggestion;
}

export async function setSuggestionStatus(id: string, status: SuggestionStatus): Promise<Suggestion | null> {
  const redis = getRedis();
  if (!redis) return null;
  const all = (await redis.hgetall<Record<string, Suggestion>>(KEY)) || {};
  const suggestion = all[id];
  if (!suggestion) return null;

  suggestion.status = status;
  suggestion.updatedAt = new Date().toISOString();
  await redis.hset(KEY, { [id]: suggestion });
  return suggestion;
}

export async function deleteSuggestion(id: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  await redis.hdel(KEY, id);
}
