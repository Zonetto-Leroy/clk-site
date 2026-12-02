import { getRedis } from "./redis";

/**
 * "staff" = messagerie interne existante (app/staff/messagerie), inchangee, cle Redis
 * historique sans prefixe de namespace. "members" = nouvel espace ouvert a tout membre
 * verifie, namespace separe pour ne jamais melanger les deux historiques. Sa page web
 * (app/messagerie) a ete retiree du site le 02/12/2026 ; les routes /api/messagerie restent
 * pour la messagerie staff et l'appli desktop.
 */
export type ChatNamespace = "staff" | "members";

function channelsKey(namespace: ChatNamespace): string {
  return namespace === "staff" ? "chat:channels" : `chat:${namespace}:channels`;
}

function messagesKeyPrefix(namespace: ChatNamespace): string {
  return namespace === "staff" ? "chat:messages:" : `chat:${namespace}:messages:`;
}

const MAX_MESSAGES_PER_CHANNEL = 200;
const DEFAULT_CHANNEL = { id: "general", name: "Général" };

export type ChatChannel = {
  id: string;
  name: string;
  createdAt: string;
  /** Si défini, ce salon "reprend" les permissions réelles de ce salon Discord (voir lib/discord.ts computeChannelAccess) au lieu d'être ouvert à tout membre vérifié. */
  discordChannelId?: string | null;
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
  authorRoleName?: string | null;
  authorRoleColor?: string | null;
  content: string;
  attachment?: ChatAttachment | null;
  timestamp: string;
};

/** Liste les salons ; crée automatiquement "Général" au tout premier accès. */
export async function listChannels(namespace: ChatNamespace = "staff"): Promise<ChatChannel[]> {
  const redis = getRedis();
  if (!redis) return [];

  const key = channelsKey(namespace);
  const all = (await redis.hgetall<Record<string, ChatChannel>>(key)) || {};
  if (Object.keys(all).length === 0) {
    const seeded: ChatChannel = { ...DEFAULT_CHANNEL, createdAt: new Date().toISOString() };
    await redis.hset(key, { [seeded.id]: seeded });
    return [seeded];
  }
  return Object.values(all).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function createChannel(
  name: string,
  namespace: ChatNamespace = "staff",
  discordChannelId?: string | null
): Promise<ChatChannel | null> {
  const redis = getRedis();
  if (!redis) return null;

  const trimmed = name.trim().slice(0, 60);
  if (!trimmed) return null;

  const channel: ChatChannel = {
    id: crypto.randomUUID(),
    name: trimmed,
    createdAt: new Date().toISOString(),
    discordChannelId: discordChannelId || null,
  };
  await redis.hset(channelsKey(namespace), { [channel.id]: channel });
  return channel;
}

export async function getChannel(channelId: string, namespace: ChatNamespace = "staff"): Promise<ChatChannel | null> {
  const redis = getRedis();
  if (!redis) return null;
  return (await redis.hget<ChatChannel>(channelsKey(namespace), channelId)) || null;
}

/** Supprime un salon et tout son historique de messages. */
export async function deleteChannel(channelId: string, namespace: ChatNamespace = "staff"): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  await redis.hdel(channelsKey(namespace), channelId);
  await redis.del(`${messagesKeyPrefix(namespace)}${channelId}`);
}

export async function getMessages(
  channelId: string,
  namespace: ChatNamespace = "staff",
  limit = 100
): Promise<ChatMessage[]> {
  const redis = getRedis();
  if (!redis) return [];
  const raw = await redis.lrange<ChatMessage>(`${messagesKeyPrefix(namespace)}${channelId}`, -limit, -1);
  return raw || [];
}

/** Poste un message (texte et/ou pièce jointe) et borne l'historique du salon (coût Redis maîtrisé). */
export async function postMessage(input: {
  channelId: string;
  namespace?: ChatNamespace;
  authorId: string;
  authorName: string;
  authorAvatarUrl: string | null;
  authorRoleName?: string | null;
  authorRoleColor?: string | null;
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
    authorRoleName: input.authorRoleName ?? null,
    authorRoleColor: input.authorRoleColor ?? null,
    content,
    attachment: input.attachment ?? null,
    timestamp: new Date().toISOString(),
  };

  const key = `${messagesKeyPrefix(input.namespace ?? "staff")}${input.channelId}`;
  await redis.rpush(key, message);
  await redis.ltrim(key, -MAX_MESSAGES_PER_CHANNEL, -1);
  return message;
}
