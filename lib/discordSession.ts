import {
  computeTopRole,
  discordAvatarUrl,
  fetchGuildMemberByBotToken,
  fetchGuildRoles,
  roleColorToHex,
} from "@/lib/discord";
import type { Session, SessionRole } from "@/lib/auth";

/**
 * Session construite à partir des rôles ACTUELS du membre, lus via le bot (pas de cache) :
 * un départ du serveur ou un changement de grade est répercuté à chaque connexion.
 * Utilisée par les connexions sans OAuth Discord (email/mot de passe, terminal MDT).
 * Retourne null si le membre ne fait plus partie du serveur CLK.
 */
export async function buildSessionFromGuild(discordId: string): Promise<Session | null> {
  const member = await fetchGuildMemberByBotToken(discordId);
  if (!member) return null;

  let roles: SessionRole[] = [];
  let topRole: SessionRole | null = null;

  if (member.roleIds.length) {
    const guildRoles = await fetchGuildRoles();
    const roleById = new Map(guildRoles.map((r) => [r.id, r]));

    roles = member.roleIds
      .map((id) => roleById.get(id))
      .filter((r): r is NonNullable<typeof r> => Boolean(r) && !r!.managed)
      .sort((a, b) => b.position - a.position)
      .map((r) => ({ id: r.id, name: r.name, color: roleColorToHex(r.color), position: r.position }));

    const top = computeTopRole(member.roleIds, guildRoles);
    topRole = top ? { id: top.id, name: top.name, color: roleColorToHex(top.color), position: top.position } : null;
  }

  return {
    discordId,
    username: member.user.username,
    displayName: member.nick || member.user.global_name || member.user.username,
    avatarUrl: discordAvatarUrl(member.user),
    isMember: true,
    roles,
    topRole,
  };
}
