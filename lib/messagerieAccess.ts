import { fetchGuildRoles, fetchGuildTextChannels, computeChannelAccess } from "./discord";
import type { ChatChannel } from "./chat";

export type ChannelAccess = { canView: boolean; canSend: boolean };

const OPEN_ACCESS: ChannelAccess = { canView: true, canSend: true };

/**
 * Résout l'accès (vue/écriture) d'un membre à plusieurs salons de la messagerie en un seul
 * aller-retour Discord (rôles + salons), en tenant compte du salon Discord lié le cas échéant
 * (voir ChatChannel.discordChannelId) — un salon sans lien reste ouvert à tout membre vérifié
 * (comportement historique, salons "app only").
 */
export async function resolveChannelsAccess(
  channels: ChatChannel[],
  memberRoleIds: string[]
): Promise<Map<string, ChannelAccess>> {
  const guildId = process.env.DISCORD_GUILD_ID;
  const result = new Map<string, ChannelAccess>();
  const linked = channels.filter((c) => c.discordChannelId);

  if (linked.length === 0 || !guildId) {
    channels.forEach((c) => result.set(c.id, OPEN_ACCESS));
    return result;
  }

  const [roles, discordChannels] = await Promise.all([fetchGuildRoles(), fetchGuildTextChannels()]);
  for (const c of channels) {
    if (!c.discordChannelId) {
      result.set(c.id, OPEN_ACCESS);
      continue;
    }
    const discordChannel = discordChannels.find((dc) => dc.id === c.discordChannelId);
    result.set(
      c.id,
      discordChannel ? computeChannelAccess(memberRoleIds, discordChannel, roles, guildId) : { canView: false, canSend: false }
    );
  }
  return result;
}

/** Version "un seul salon", pour les routes qui n'ont besoin de vérifier qu'un accès précis. */
export async function resolveChannelAccess(channel: ChatChannel, memberRoleIds: string[]): Promise<ChannelAccess> {
  const map = await resolveChannelsAccess([channel], memberRoleIds);
  return map.get(channel.id) ?? OPEN_ACCESS;
}
