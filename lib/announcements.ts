import {
  fetchChannelMessages,
  fetchChannelName,
  fetchGuildRoles,
  fetchMemberDisplayNameById,
  type ChannelMessage,
} from "./discord";
import { extractMentionIds, type MarkupContext } from "./discordMarkup";

/**
 * Annonces du salon #annonces, avec les mentions de salon/rôle/membre déjà résolues
 * (voir lib/discordMarkup.tsx) pour un rendu direct via renderDiscordContent.
 */
export async function fetchResolvedAnnouncements(
  limit: number
): Promise<{ announcements: ChannelMessage[]; markupCtx: MarkupContext }> {
  const channelId = process.env.ANNOUNCEMENTS_CHANNEL_ID;
  const [announcements, guildRoles] = await Promise.all([
    channelId ? fetchChannelMessages(channelId, limit) : Promise.resolve([]),
    fetchGuildRoles(),
  ]);
  const roleById = new Map(guildRoles.map((r) => [r.id, r]));

  const mentionIds = announcements.reduce(
    (acc, msg) => {
      const { channelIds, userIds } = extractMentionIds(msg.content);
      channelIds.forEach((id) => acc.channelIds.add(id));
      userIds.forEach((id) => acc.userIds.add(id));
      return acc;
    },
    { channelIds: new Set<string>(), userIds: new Set<string>() }
  );
  const [channelNamePairs, userNamePairs] = await Promise.all([
    Promise.all([...mentionIds.channelIds].map(async (id) => [id, await fetchChannelName(id)] as const)),
    Promise.all([...mentionIds.userIds].map(async (id) => [id, await fetchMemberDisplayNameById(id)] as const)),
  ]);

  return {
    announcements,
    markupCtx: {
      roleById,
      channelNameById: new Map(channelNamePairs.filter(([, name]) => name).map(([id, name]) => [id, name!])),
      userNameById: new Map(userNamePairs.filter(([, name]) => name).map(([id, name]) => [id, name!])),
    },
  };
}
