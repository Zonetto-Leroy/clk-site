const DISCORD_API = "https://discord.com/api/v10";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} manquant dans .env.local`);
  return value;
}

export type DiscordTokenResponse = {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token: string;
  scope: string;
};

/** Échange le "code" OAuth reçu du callback contre un access token utilisateur. */
export async function exchangeCodeForToken(code: string): Promise<DiscordTokenResponse> {
  const body = new URLSearchParams({
    client_id: requireEnv("DISCORD_CLIENT_ID"),
    client_secret: requireEnv("DISCORD_CLIENT_SECRET"),
    grant_type: "authorization_code",
    code,
    redirect_uri: requireEnv("DISCORD_REDIRECT_URI"),
  });

  const res = await fetch(`${DISCORD_API}/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!res.ok) {
    throw new Error(`Échec de l'échange OAuth Discord (${res.status}): ${await res.text()}`);
  }
  return res.json();
}

export type DiscordUser = {
  id: string;
  username: string;
  avatar: string | null;
};

/** Récupère l'identité du visiteur via SON propre access token (scope "identify"). */
export async function fetchDiscordUser(accessToken: string): Promise<DiscordUser> {
  const res = await fetch(`${DISCORD_API}/users/@me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`Impossible de récupérer le profil Discord (${res.status})`);
  return res.json();
}

export function discordAvatarUrl(user: DiscordUser): string | null {
  if (!user.avatar) return null;
  return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=64`;
}

/**
 * Récupère les rôles du visiteur sur le serveur CLK, via SON propre access token
 * (scope "guilds.members.read"). Retourne null s'il n'est pas membre du serveur.
 */
export async function fetchMemberRoleIds(accessToken: string): Promise<string[] | null> {
  const guildId = requireEnv("DISCORD_GUILD_ID");
  const res = await fetch(`${DISCORD_API}/users/@me/guilds/${guildId}/member`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (res.status === 404) return null; // pas membre du serveur
  if (!res.ok) throw new Error(`Impossible de récupérer les rôles Discord (${res.status})`);

  const data = await res.json();
  return (data.roles as string[]) || [];
}

export type DiscordRoleDef = {
  id: string;
  name: string;
  color: number;
  position: number;
  managed: boolean; // rôle géré par une intégration (bot), à exclure de l'affichage "grade"
};

/**
 * Récupère la définition complète des rôles du serveur CLK via le TOKEN DU BOT
 * (le visiteur n'a accès qu'aux IDs de ses rôles, pas à leurs noms/couleurs —
 * c'est le bot qui "connaît" le serveur et comble cette info, comme demandé).
 */
export async function fetchGuildRoles(): Promise<DiscordRoleDef[]> {
  const guildId = requireEnv("DISCORD_GUILD_ID");
  const botToken = requireEnv("DISCORD_BOT_TOKEN");

  const res = await fetch(`${DISCORD_API}/guilds/${guildId}/roles`, {
    headers: { Authorization: `Bot ${botToken}` },
    next: { revalidate: 300 }, // cache 5 min : les rôles du serveur changent rarement
  });
  if (!res.ok) throw new Error(`Impossible de récupérer les rôles du serveur (${res.status})`);
  return res.json();
}

export function roleColorToHex(color: number): string {
  if (!color) return "#99a1af"; // gris par défaut (rôle sans couleur sur Discord)
  return `#${color.toString(16).padStart(6, "0")}`;
}

export type GuildStats = {
  memberCount: number;
  onlineCount: number;
  boostCount: number;
};

/** Statistiques publiques du serveur (compteurs approximatifs fournis par Discord). */
export async function fetchGuildStats(): Promise<GuildStats | null> {
  const guildId = requireEnv("DISCORD_GUILD_ID");
  const botToken = requireEnv("DISCORD_BOT_TOKEN");

  const res = await fetch(`${DISCORD_API}/guilds/${guildId}?with_counts=true`, {
    headers: { Authorization: `Bot ${botToken}` },
    next: { revalidate: 300 },
  });
  if (!res.ok) return null;

  const data = await res.json();
  return {
    memberCount: data.approximate_member_count ?? 0,
    onlineCount: data.approximate_presence_count ?? 0,
    boostCount: data.premium_subscription_count ?? 0,
  };
}

export type StaffMember = {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  roleIds: string[];
};

/**
 * Liste des membres possédant le rôle staff (EQUIPE CLK), via le token du bot —
 * seul moyen d'obtenir la liste complète des membres du serveur (le token du
 * visiteur ne donne accès qu'à lui-même).
 */
export async function fetchStaffMembers(): Promise<StaffMember[]> {
  const guildId = requireEnv("DISCORD_GUILD_ID");
  const botToken = requireEnv("DISCORD_BOT_TOKEN");
  const staffRoleId = process.env.STAFF_ROLE_ID;
  if (!staffRoleId) return [];

  const members: Array<{
    user: { id: string; username: string; global_name: string | null; avatar: string | null; bot?: boolean };
    nick: string | null;
    avatar: string | null;
    roles: string[];
  }> = [];

  let after = "0";
  for (let i = 0; i < 10; i++) {
    const res = await fetch(
      `${DISCORD_API}/guilds/${guildId}/members?limit=1000&after=${after}`,
      { headers: { Authorization: `Bot ${botToken}` }, next: { revalidate: 300 } }
    );
    if (!res.ok) break;
    const batch = await res.json();
    if (!Array.isArray(batch) || batch.length === 0) break;
    members.push(...batch);
    if (batch.length < 1000) break;
    after = batch[batch.length - 1].user.id;
  }

  return members
    .filter((m) => m.roles.includes(staffRoleId) && !m.user.bot)
    .map((m) => ({
      id: m.user.id,
      displayName: m.nick || m.user.global_name || m.user.username,
      avatarUrl: m.avatar
        ? `https://cdn.discordapp.com/guilds/${guildId}/users/${m.user.id}/avatars/${m.avatar}.png?size=64`
        : m.user.avatar
          ? `https://cdn.discordapp.com/avatars/${m.user.id}/${m.user.avatar}.png?size=64`
          : null,
      roleIds: m.roles,
    }));
}
