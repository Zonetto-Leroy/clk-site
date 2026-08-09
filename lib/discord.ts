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
