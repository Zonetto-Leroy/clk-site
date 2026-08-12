import { getRedis } from "./redis";

const CHANNELS_KEY = "chat:channels";
const MESSAGES_KEY_PREFIX = "chat:messages:";
const MAX_MESSAGES_PER_CHANNEL = 200;
const DEFAULT_CHANNEL = { id: "general", name: "Général" };

export type ChatChannel = {
  id: string;
  name: string;
  createdAt: string;
};

export type ChatAttachment = {
  url: string;
  contentType: string;
  name: string;
};

export type ChatMessage = {
  id: string;
  channelId: string;
  authorId: string;
  authorName: string;
  authorAvatarUrl: string | null;
  content: string;
  attachment?: ChatAttachment | null;
  timestamp: string;
};

/** Liste les salons ; crée automatiquement "Général" au tout premier accès. */
export async function listChannels(): Promise<ChatChannel[]> {
  const redis = getRedis();
  if (!redis) return [];

  const all = (await redis.hgetall<Record<string, ChatChannel>>(CHANNELS_KEY)) || {};
  if (Object.keys(all).length === 0) {
    const seeded: ChatChannel = { ...DEFAULT_CHANNEL, createdAt: new Date().toISOString() };
    await redis.hset(CHANNELS_KEY, { [seeded.id]: seeded });
    return [seeded];
  }
  return Object.values(all).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function createChannel(name: string): Promise<ChatChannel | null> {
  const redis = getRedis();
  if (!redis) return null;

  const trimmed = name.trim().slice(0, 60);
  if (!trimmed) return null;

  const channel: ChatChannel = {
    id: crypto.randomUUID(),
    name: trimmed,
    createdAt: new Date().toISOString(),
  };
  await redis.hset(CHANNELS_KEY, { [channel.id]: channel });
  return channel;
}

/** Supprime un salon et tout son historique de messages. */
export async function deleteChannel(channelId: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  await redis.hdel(CHANNELS_KEY, channelId);
  await redis.del(`${MESSAGES_KEY_PREFIX}${channelId}`);
}

export async function getMessages(channelId: string, limit = 100): Promise<ChatMessage[]> {
  const redis = getRedis();
  if (!redis) return [];
  const raw = await redis.lrange<ChatMessage>(`${MESSAGES_KEY_PREFIX}${channelId}`, -limit, -1);
  return raw || [];
}

/** Poste un message (texte et/ou pièce jointe) et borne l'historique du salon (coût Redis maîtrisé). */
export async function postMessage(input: {
  channelId: string;
  authorId: string;
  authorName: string;
  authorAvatarUrl: string | null;
  content: string;
  attachment?: ChatAttachment | null;
}): Promise<ChatMessage | null> {
  const redis = getRedis();
  if (!redis) return null;

  const content = input.content.trim().slice(0, 2000);
  if (!content && !input.attachment) return null;

  const message: ChatMessage = {
    id: crypto.randomUUID(),
    channelId: input.channelId,
    authorId: input.authorId,
    authorName: input.authorName,
    authorAvatarUrl: input.authorAvatarUrl,
    content,
    attachment: input.attachment ?? null,
    timestamp: new Date().toISOString(),
  };

  const key = `${MESSAGES_KEY_PREFIX}${input.channelId}`;
  await redis.rpush(key, message);
  await redis.ltrim(key, -MAX_MESSAGES_PER_CHANNEL, -1);
  return message;
}
