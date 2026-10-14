import { getRedis } from "./redis";

const KEY = "news:all";

export type NewsCategory = "annonce" | "patch_note" | "evenement";

export const NEWS_CATEGORIES: NewsCategory[] = ["annonce", "patch_note", "evenement"];
export const NEWS_CATEGORY_LABELS: Record<NewsCategory, string> = {
  annonce: "Annonce",
  patch_note: "Patch note",
  evenement: "Événement",
};

export type NewsPost = {
  id: string;
  title: string;
  content: string;
  category: NewsCategory;
  authorName: string;
  createdAt: string;
};

export async function listNews(): Promise<NewsPost[]> {
  const redis = getRedis();
  if (!redis) return [];
  const all = (await redis.hgetall<Record<string, NewsPost>>(KEY)) || {};
  return Object.values(all).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createNews(input: {
  title: string;
  content: string;
  category: string;
  authorName: string;
}): Promise<NewsPost | null> {
  const redis = getRedis();
  if (!redis) return null;

  const title = input.title.trim().slice(0, 150);
  if (!title) return null;

  const category = (NEWS_CATEGORIES as string[]).includes(input.category) ? (input.category as NewsCategory) : "annonce";

  const post: NewsPost = {
    id: crypto.randomUUID(),
    title,
    content: input.content.slice(0, 8000),
    category,
    authorName: input.authorName,
    createdAt: new Date().toISOString(),
  };
  await redis.hset(KEY, { [post.id]: post });
  return post;
}

export async function deleteNews(id: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  await redis.hdel(KEY, id);
}
