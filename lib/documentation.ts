import { getRedis } from "./redis";

const KEY = "documentation:all";

export type DocAttachment = {
  url: string;
  name: string;
  contentType: string;
};

export type DocArticle = {
  id: string;
  title: string;
  content: string;
  category: string;
  attachment?: DocAttachment | null;
  updatedAt: string;
  updatedBy: string;
};

export async function listArticles(): Promise<DocArticle[]> {
  const redis = getRedis();
  if (!redis) return [];
  const all = (await redis.hgetall<Record<string, DocArticle>>(KEY)) || {};
  return Object.values(all).sort((a, b) => a.category.localeCompare(b.category) || a.title.localeCompare(b.title));
}

export async function getArticle(id: string): Promise<DocArticle | null> {
  const redis = getRedis();
  if (!redis) return null;
  const all = (await redis.hgetall<Record<string, DocArticle>>(KEY)) || {};
  return all[id] || null;
}

export async function upsertArticle(input: {
  id?: string;
  title: string;
  content: string;
  category: string;
  attachment?: DocAttachment | null;
  updatedBy: string;
}): Promise<DocArticle | null> {
  const redis = getRedis();
  if (!redis) return null;

  const title = input.title.trim().slice(0, 120);
  if (!title) return null;

  const article: DocArticle = {
    id: input.id || crypto.randomUUID(),
    title,
    content: input.content.slice(0, 20000),
    category: input.category.trim().slice(0, 40) || "Général",
    attachment: input.attachment ?? null,
    updatedAt: new Date().toISOString(),
    updatedBy: input.updatedBy,
  };
  await redis.hset(KEY, { [article.id]: article });
  return article;
}

export async function deleteArticle(id: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  await redis.hdel(KEY, id);
}
