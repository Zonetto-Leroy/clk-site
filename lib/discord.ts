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
  return exchangeCodeForTokenWithRedirect(code, requireEnv("DISCORD_REDIRECT_URI"));
}

/** Comme exchangeCodeForToken, mais avec un redirect_uri explicite (doit être identique
 * à celui utilisé pour générer le code — ex: le flux OAuth de l'appli desktop, qui a son
 * propre redirect_uri enregistré côté Discord). */
export async function exchangeCodeForTokenWithRedirect(code: string, redirectUri: string): Promise<DiscordTokenResponse> {
  const body = new URLSearchParams({
    client_id: requireEnv("DISCORD_CLIENT_ID"),
    client_secret: requireEnv("DISCORD_CLIENT_SECRET"),
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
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
  global_name: string | null;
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

export type DiscordGuildMember = {
  roleIds: string[];
};

/**
 * Récupère les rôles du visiteur sur le serveur CLK, via SON propre access token
 * (scope "guilds.members.read"). Retourne null s'il n'est pas membre du serveur.
 */
export async function fetchGuildMember(accessToken: string): Promise<DiscordGuildMember | null> {
  const guildId = requireEnv("DISCORD_GUILD_ID");
  const res = await fetch(`${DISCORD_API}/users/@me/guilds/${guildId}/member`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (res.status === 404) return null; // pas membre du serveur
  if (!res.ok) throw new Error(`Impossible de récupérer les rôles Discord (${res.status})`);

  const data = await res.json();
  return { roleIds: (data.roles as string[]) || [] };
}

/**
 * Pseudo serveur d'un membre précis via le token du bot — même principe que le roster/staff
 * (fiable), contrairement à l'endpoint "@me" côté utilisateur qui ne renvoie pas toujours "nick".
 */
export async function fetchMemberNick(userId: string): Promise<string | null> {
  const member = await fetchGuildMemberByBotToken(userId);
  return member?.nick ?? null;
}

/**
 * Pseudo + roles d'un membre precis via le token du bot (pas besoin de son access token
 * OAuth) — sert a revalider ses permissions a chaque connexion par email/mot de passe
 * (voir app/api/account/login), sans lui refaire refaire tout le flux Discord.
 */
export async function fetchGuildMemberByBotToken(
  userId: string
): Promise<{ nick: string | null; roleIds: string[]; user: DiscordUser } | null> {
  const guildId = requireEnv("DISCORD_GUILD_ID");
  const botToken = requireEnv("DISCORD_BOT_TOKEN");
  const res = await fetch(`${DISCORD_API}/guilds/${guildId}/members/${userId}`, {
    headers: { Authorization: `Bot ${botToken}` },
  });
  if (!res.ok) return null; // 404 = plus membre du serveur

  const data = await res.json();
  return {
    nick: (data.nick as string | null) ?? null,
    roleIds: (data.roles as string[]) || [],
    user: data.user as DiscordUser,
  };
}

/** Nom d'un salon (pour résoudre les mentions "#salon" dans le contenu brut des messages). */
export async function fetchChannelName(channelId: string): Promise<string | null> {
  const botToken = requireEnv("DISCORD_BOT_TOKEN");
  const res = await fetch(`${DISCORD_API}/channels/${channelId}`, {
    headers: { Authorization: `Bot ${botToken}` },
    next: { revalidate: 300 },
  });
  if (!res.ok) return null;

  const data = await res.json();
  return (data.name as string | null) ?? null;
}

/** Pseudo affiché d'un membre (pour résoudre les mentions "@membre" dans le contenu brut des messages). */
export async function fetchMemberDisplayNameById(userId: string): Promise<string | null> {
  const guildId = requireEnv("DISCORD_GUILD_ID");
  const botToken = requireEnv("DISCORD_BOT_TOKEN");
  const res = await fetch(`${DISCORD_API}/guilds/${guildId}/members/${userId}`, {
    headers: { Authorization: `Bot ${botToken}` },
    next: { revalidate: 300 },
  });
  if (!res.ok) return null;

  const data = await res.json();
  return (data.nick as string | null) || (data.user?.global_name as string | null) || (data.user?.username as string | null) || null;
}

export type DiscordRoleDef = {
  id: string;
  name: string;
  color: number;
  position: number;
  managed: boolean; // rôle géré par une intégration (bot), à exclure de l'affichage "grade"
  permissions: string; // bitfield (chaîne, car > Number.MAX_SAFE_INTEGER) — voir computeChannelAccess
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

type RawMember = {
  user: { id: string; username: string; global_name: string | null; avatar: string | null; bot?: boolean };
  nick: string | null;
  avatar: string | null;
  roles: string[];
};

/** Pagine sur tous les membres du serveur via le token du bot (le token du visiteur ne donne accès qu'à lui-même). */
async function fetchRawMembers(): Promise<RawMember[]> {
  const guildId = requireEnv("DISCORD_GUILD_ID");
  const botToken = requireEnv("DISCORD_BOT_TOKEN");

  const members: RawMember[] = [];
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
  return members;
}

function memberAvatarUrl(guildId: string, m: RawMember): string | null {
  if (m.avatar) return `https://cdn.discordapp.com/guilds/${guildId}/users/${m.user.id}/avatars/${m.avatar}.png?size=64`;
  if (m.user.avatar) return `https://cdn.discordapp.com/avatars/${m.user.id}/${m.user.avatar}.png?size=64`;
  return null;
}

/** Le rôle le plus haut d'un membre (hors @everyone et rôles gérés par une intégration), ex: pour afficher son "grade". */
export function computeTopRole(memberRoleIds: string[], guildRoles: DiscordRoleDef[]): DiscordRoleDef | null {
  const roleById = new Map(guildRoles.map((r) => [r.id, r]));
  const owned = memberRoleIds
    .map((id) => roleById.get(id))
    .filter((r): r is DiscordRoleDef => r != null && !r.managed)
    .sort((a, b) => b.position - a.position);
  return owned[0] ?? null;
}

export type StaffMember = {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  roleIds: string[];
};

/** Liste des membres possédant un rôle précis. */
async function fetchMembersByRoleId(roleId: string): Promise<StaffMember[]> {
  const guildId = requireEnv("DISCORD_GUILD_ID");
  const members = await fetchRawMembers();

  return members
    .filter((m) => m.roles.includes(roleId) && !m.user.bot)
    .map((m) => ({
      id: m.user.id,
      displayName: m.nick || m.user.global_name || m.user.username,
      avatarUrl: memberAvatarUrl(guildId, m),
      roleIds: m.roles,
    }));
}

/** Liste des membres possédant le rôle staff (EQUIPE CLK). */
export async function fetchStaffMembers(): Promise<StaffMember[]> {
  const staffRoleId = process.env.STAFF_ROLE_ID;
  if (!staffRoleId) return [];
  return fetchMembersByRoleId(staffRoleId);
}

/** Rôle Discord « STAFF CLK » (celui qui donne aussi l'accès au menu clk-admin en jeu). */
export const STAFF_CLK_ROLE_ID = "1550835270738387084";

/**
 * Équipe affichée publiquement (écran de chargement FiveM) : membres ayant le rôle staff du site
 * (STAFF_ROLE_ID) ou le rôle STAFF CLK. Les pages Staff du site gardent fetchStaffMembers.
 */
export async function fetchPublicStaffMembers(): Promise<StaffMember[]> {
  const roleIds = [process.env.STAFF_ROLE_ID, STAFF_CLK_ROLE_ID].filter((id): id is string => Boolean(id));
  const guildId = requireEnv("DISCORD_GUILD_ID");
  const members = await fetchRawMembers();

  return members
    .filter((m) => !m.user.bot && m.roles.some((r) => roleIds.includes(r)))
    .map((m) => ({
      id: m.user.id,
      displayName: m.nick || m.user.global_name || m.user.username,
      avatarUrl: memberAvatarUrl(guildId, m),
      roleIds: m.roles,
    }));
}

export type LeoRosterMember = {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  grade: string;
};

/** Grades LEO du plus haut au plus bas — un membre affiche son grade le plus haut parmi ceux-ci. */
const LEO_GRADE_ROLES: Array<{ envVar: string; label: string }> = [
  { envVar: "LEO_SUPERVISOR_ROLE_ID", label: "LEO Supervisor" },
  { envVar: "FTO_ROLE_ID", label: "Field Training Officer" },
  { envVar: "LEO_ROLE_ID", label: "Law Enforcement Officer" },
  { envVar: "PROBATIONARY_LEO_ROLE_ID", label: "Probationary LEO" },
];

/** Membres tenant au moins un grade LEO (Probationary -> Supervisor), avec leur grade le plus haut. */
export async function fetchLeoRoster(): Promise<LeoRosterMember[]> {
  const roleIds = LEO_GRADE_ROLES.map((g) => process.env[g.envVar]).filter((v): v is string => Boolean(v));
  if (roleIds.length === 0) return [];

  const guildId = requireEnv("DISCORD_GUILD_ID");
  const members = await fetchRawMembers();

  return members
    .filter((m) => !m.user.bot && m.roles.some((r) => roleIds.includes(r)))
    .map((m) => {
      const grade = LEO_GRADE_ROLES.find((g) => {
        const id = process.env[g.envVar];
        return id && m.roles.includes(id);
      });
      return {
        id: m.user.id,
        displayName: m.nick || m.user.global_name || m.user.username,
        avatarUrl: memberAvatarUrl(guildId, m),
        grade: grade?.label ?? "Law Enforcement Officer",
      };
    })
    .sort((a, b) => a.displayName.localeCompare(b.displayName));
}

export type HierarchyRank = { rank: string; members: LeoRosterMember[] };

const DISPATCH_GRADE_ROLES: Array<{ envVar: string; label: string }> = [
  { envVar: "DISPATCH_MANAGER_ROLE_ID", label: "Dispatch Manager" },
  { envVar: "DISPATCHER_ROLE_ID", label: "Dispatcher" },
  { envVar: "TRIAL_DISPATCHER_ROLE_ID", label: "Trial Dispatcher" },
];

function groupByGrade(
  members: Array<{ id: string; displayName: string; avatarUrl: string | null; roles: string[] }>,
  gradeRoles: Array<{ envVar: string; label: string }>
): HierarchyRank[] {
  return gradeRoles
    .map((g) => {
      const roleId = process.env[g.envVar];
      if (!roleId) return { rank: g.label, members: [] };
      return {
        rank: g.label,
        members: members
          .filter((m) => m.roles.includes(roleId))
          .map((m) => ({ id: m.id, displayName: m.displayName, avatarUrl: m.avatarUrl, grade: g.label }))
          .sort((a, b) => a.displayName.localeCompare(b.displayName)),
      };
    })
    .filter((g) => g.members.length > 0);
}

/**
 * Hierarchie du serveur, construite a partir des VRAIS roles Discord — pas de role LAPD/LASD
 * distinct sur ce serveur : les deux partagent la meme echelle de grades LEO generique
 * (Probationary -> Supervisor). Le CHP est un role ajoute par-dessus ce meme grade, pas une
 * echelle a part ; on filtre donc les memes membres LEO par ce role plutot que d'inventer
 * une hierarchie CHP independante.
 */
export async function fetchHierarchy(): Promise<{ leo: HierarchyRank[]; chp: HierarchyRank[]; dispatch: HierarchyRank[] }> {
  const guildId = requireEnv("DISCORD_GUILD_ID");
  const members = await fetchRawMembers();
  const humanMembers = members
    .filter((m) => !m.user.bot)
    .map((m) => ({
      id: m.user.id,
      displayName: m.nick || m.user.global_name || m.user.username,
      avatarUrl: memberAvatarUrl(guildId, m),
      roles: m.roles,
    }));

  const chpRoleId = process.env.CHP_ROLE_ID;
  const chpMembers = chpRoleId ? humanMembers.filter((m) => m.roles.includes(chpRoleId)) : [];

  return {
    leo: groupByGrade(humanMembers, LEO_GRADE_ROLES),
    chp: groupByGrade(chpMembers, LEO_GRADE_ROLES),
    dispatch: groupByGrade(humanMembers, DISPATCH_GRADE_ROLES),
  };
}

export type RosterMember = {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  topRole: DiscordRoleDef | null;
};

/** Annuaire public : tous les membres humains du serveur, triés par grade (rôle le plus haut d'abord). */
export async function fetchRosterMembers(): Promise<RosterMember[]> {
  const guildId = requireEnv("DISCORD_GUILD_ID");
  const [members, guildRoles] = await Promise.all([fetchRawMembers(), fetchGuildRoles()]);

  return members
    .filter((m) => !m.user.bot)
    .map((m) => ({
      id: m.user.id,
      displayName: m.nick || m.user.global_name || m.user.username,
      avatarUrl: memberAvatarUrl(guildId, m),
      topRole: computeTopRole(m.roles, guildRoles),
    }))
    .sort((a, b) => (b.topRole?.position ?? -1) - (a.topRole?.position ?? -1));
}

export type DiscordChannelDef = {
  id: string;
  name: string;
  type: number;
  parentId: string | null;
  position: number;
  permissionOverwrites: Array<{ id: string; type: number; allow: string; deny: string }>;
};

/** Salons texte (et annonces) du serveur, avec leurs permission overwrites — via le token du bot. */
export async function fetchGuildTextChannels(): Promise<DiscordChannelDef[]> {
  const guildId = requireEnv("DISCORD_GUILD_ID");
  const botToken = requireEnv("DISCORD_BOT_TOKEN");

  const res = await fetch(`${DISCORD_API}/guilds/${guildId}/channels`, {
    headers: { Authorization: `Bot ${botToken}` },
    next: { revalidate: 60 },
  });
  if (!res.ok) return [];

  const data: Array<{
    id: string;
    name: string;
    type: number;
    parent_id: string | null;
    position: number;
    permission_overwrites?: Array<{ id: string; type: number; allow: string; deny: string }>;
  }> = await res.json();

  return data
    .filter((c) => c.type === 0 || c.type === 5) // GUILD_TEXT / GUILD_ANNOUNCEMENT
    .map((c) => ({
      id: c.id,
      name: c.name,
      type: c.type,
      parentId: c.parent_id,
      position: c.position,
      permissionOverwrites: c.permission_overwrites || [],
    }))
    .sort((a, b) => a.position - b.position);
}

const PERMISSION_ADMINISTRATOR = BigInt(1) << BigInt(3);
const PERMISSION_VIEW_CHANNEL = BigInt(1) << BigInt(10);
const PERMISSION_SEND_MESSAGES = BigInt(1) << BigInt(11);

/**
 * Reproduit l'algorithme officiel de résolution des permissions Discord (base des rôles,
 * puis overwrite @everyone, puis overwrite des rôles du membre — Administrator court-circuite
 * tout) pour qu'un salon de la messagerie de l'appli ait EXACTEMENT les mêmes droits de
 * visibilité/écriture que son salon Discord équivalent, sans dupliquer la config des rôles.
 */
export function computeChannelAccess(
  memberRoleIds: string[],
  channel: DiscordChannelDef,
  guildRoles: DiscordRoleDef[],
  guildId: string
): { canView: boolean; canSend: boolean } {
  const roleById = new Map(guildRoles.map((r) => [r.id, r]));

  let base = BigInt(roleById.get(guildId)?.permissions ?? "0"); // @everyone (id === guildId)
  for (const roleId of memberRoleIds) {
    const role = roleById.get(roleId);
    if (role) base |= BigInt(role.permissions);
  }

  if ((base & PERMISSION_ADMINISTRATOR) === PERMISSION_ADMINISTRATOR) {
    return { canView: true, canSend: true };
  }

  let permissions = base;
  const overwrites = channel.permissionOverwrites;

  const everyoneOverwrite = overwrites.find((o) => o.id === guildId && o.type === 0);
  if (everyoneOverwrite) {
    permissions &= ~BigInt(everyoneOverwrite.deny);
    permissions |= BigInt(everyoneOverwrite.allow);
  }

  let allow = BigInt(0);
  let deny = BigInt(0);
  for (const roleId of memberRoleIds) {
    const overwrite = overwrites.find((o) => o.id === roleId && o.type === 0);
    if (overwrite) {
      allow |= BigInt(overwrite.allow);
      deny |= BigInt(overwrite.deny);
    }
  }
  permissions &= ~deny;
  permissions |= allow;

  return {
    canView: (permissions & PERMISSION_VIEW_CHANNEL) === PERMISSION_VIEW_CHANNEL,
    canSend: (permissions & PERMISSION_SEND_MESSAGES) === PERMISSION_SEND_MESSAGES,
  };
}

export type ChannelMessage = {
  id: string;
  authorName: string;
  authorAvatarUrl: string | null;
  content: string;
  timestamp: string;
};

/**
 * Derniers messages d'un salon Discord (utilisé pour afficher les annonces staff sans
 * avoir besoin d'un vrai back-office : le staff poste dans le salon Discord comme
 * d'habitude, le site se contente de relire ce salon via le token du bot).
 */
export async function fetchChannelMessages(channelId: string, limit = 10): Promise<ChannelMessage[]> {
  const botToken = requireEnv("DISCORD_BOT_TOKEN");

  const res = await fetch(`${DISCORD_API}/channels/${channelId}/messages?limit=${limit}`, {
    headers: { Authorization: `Bot ${botToken}` },
    next: { revalidate: 120 },
  });
  if (!res.ok) return [];

  const data: Array<{
    id: string;
    content: string;
    timestamp: string;
    author: { id: string; username: string; global_name: string | null; avatar: string | null };
    member?: { nick: string | null };
  }> = await res.json();

  return data
    .filter((m) => m.content)
    .map((m) => ({
      id: m.id,
      authorName: m.member?.nick || m.author.global_name || m.author.username,
      authorAvatarUrl: m.author.avatar
        ? `https://cdn.discordapp.com/avatars/${m.author.id}/${m.author.avatar}.png?size=64`
        : null,
      content: m.content,
      timestamp: m.timestamp,
    }));
}

export type GalleryImage = {
  id: string;
  src: string;
  alt: string;
  timestamp: string;
};

/**
 * Images postées dans le salon Discord #galerie — pas de vrai back-office,
 * l'équipe/les membres postent leurs photos dans le salon comme d'habitude,
 * le site relit ce salon via le token du bot (même principe que les annonces staff).
 */
export async function fetchGalleryImages(channelId: string, limit = 50): Promise<GalleryImage[]> {
  const botToken = requireEnv("DISCORD_BOT_TOKEN");

  const res = await fetch(`${DISCORD_API}/channels/${channelId}/messages?limit=${limit}`, {
    headers: { Authorization: `Bot ${botToken}` },
    next: { revalidate: 300 },
  });
  if (!res.ok) return [];

  const data: Array<{
    id: string;
    timestamp: string;
    attachments: Array<{ id: string; filename: string; content_type?: string; url: string; proxy_url: string }>;
  }> = await res.json();

  return data.flatMap((m) =>
    (m.attachments || [])
      .filter((a) => a.content_type?.startsWith("image/"))
      .map((a) => ({
        id: a.id,
        src: a.proxy_url || a.url,
        alt: a.filename,
        timestamp: m.timestamp,
      }))
  );
}

export type DiscordRawEmbed = {
  title?: string;
  description?: string;
  color?: number;
  timestamp?: string;
  footer?: { text: string; icon_url?: string };
  author?: { name: string; icon_url?: string };
  thumbnail?: { url: string };
  image?: { url: string };
  fields?: Array<{ name: string; value: string; inline?: boolean }>;
};

/** Dernier embed posté dans un salon, quel qu'il soit. */
export async function fetchLatestEmbed(channelId: string): Promise<DiscordRawEmbed | null> {
  const botToken = requireEnv("DISCORD_BOT_TOKEN");

  const res = await fetch(`${DISCORD_API}/channels/${channelId}/messages?limit=5`, {
    headers: { Authorization: `Bot ${botToken}` },
    next: { revalidate: 30 },
  });
  if (!res.ok) return null;

  const data: Array<{ embeds?: DiscordRawEmbed[] }> = await res.json();
  for (const msg of data) {
    if (msg.embeds && msg.embeds.length > 0) return msg.embeds[0];
  }
  return null;
}

/**
 * Comme fetchLatestEmbed, mais cible un embed précis par son titre — utile quand un salon
 * contient plusieurs embeds différents (ex: celui de txAdmin ET celui d'un autre bot dans #status).
 */
export async function fetchEmbedByTitle(
  channelId: string,
  titleIncludes: string,
  limit = 20
): Promise<DiscordRawEmbed | null> {
  const botToken = requireEnv("DISCORD_BOT_TOKEN");

  const res = await fetch(`${DISCORD_API}/channels/${channelId}/messages?limit=${limit}`, {
    headers: { Authorization: `Bot ${botToken}` },
    next: { revalidate: 30 },
  });
  if (!res.ok) return null;

  const data: Array<{ embeds?: DiscordRawEmbed[] }> = await res.json();
  for (const msg of data) {
    const embed = msg.embeds?.[0];
    if (embed?.title?.includes(titleIncludes)) return embed;
  }
  return null;
}

export type DiscordEmbed = {
  title?: string;
  description?: string;
  url?: string;
  color?: number;
  author?: { name: string; icon_url?: string };
  thumbnail?: { url: string };
  fields?: Array<{ name: string; value: string; inline?: boolean }>;
  footer?: { text: string; icon_url?: string };
  timestamp?: string;
};

export type DiscordButton = {
  label: string;
  customId: string;
  style: "primary" | "secondary" | "success" | "danger";
};

const BUTTON_STYLES: Record<DiscordButton["style"], number> = {
  primary: 1,
  secondary: 2,
  success: 3,
  danger: 4,
};

export type DiscordApiResult = { ok: boolean; error?: string; id?: string };

/** Poste un message (avec embed(s) et boutons optionnels) dans un salon via le token du bot. */
export async function postChannelMessage(
  channelId: string,
  embeds: DiscordEmbed[],
  buttons: DiscordButton[] = []
): Promise<DiscordApiResult> {
  const botToken = requireEnv("DISCORD_BOT_TOKEN");
  const components = buttons.length
    ? [
        {
          type: 1,
          components: buttons.map((b) => ({
            type: 2,
            style: BUTTON_STYLES[b.style],
            label: b.label,
            custom_id: b.customId,
          })),
        },
      ]
    : undefined;

  const res = await fetch(`${DISCORD_API}/channels/${channelId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bot ${botToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ embeds, components }),
  });
  if (!res.ok) return { ok: false, error: await res.text() };
  const posted: { id: string } = await res.json();
  return { ok: true, id: posted.id };
}

/** Édite un message existant du bot (même principe que postChannelMessage, mais en PATCH). */
export async function editChannelMessage(
  channelId: string,
  messageId: string,
  embeds: DiscordEmbed[]
): Promise<DiscordApiResult> {
  const botToken = requireEnv("DISCORD_BOT_TOKEN");

  const res = await fetch(`${DISCORD_API}/channels/${channelId}/messages/${messageId}`, {
    method: "PATCH",
    headers: { Authorization: `Bot ${botToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ embeds }),
  });
  if (res.ok) return { ok: true };
  return { ok: false, error: await res.text() };
}

/** Supprime un message posté par le bot (ex: une annonce de session retirée par le staff). */
export async function deleteChannelMessage(channelId: string, messageId: string): Promise<DiscordApiResult> {
  const botToken = requireEnv("DISCORD_BOT_TOKEN");

  const res = await fetch(`${DISCORD_API}/channels/${channelId}/messages/${messageId}`, {
    method: "DELETE",
    headers: { Authorization: `Bot ${botToken}` },
  });
  if (res.ok) return { ok: true };
  return { ok: false, error: await res.text() };
}

/**
 * Cherche, parmi les derniers messages d'un salon, celui dont le premier embed a un titre
 * contenant `titleIncludes` — sert à retrouver le message de statut à éditer plutôt que d'en
 * reposter un nouveau à chaque vérification.
 */
export async function findMessageByEmbedTitle(
  channelId: string,
  titleIncludes: string
): Promise<string | null> {
  const botToken = requireEnv("DISCORD_BOT_TOKEN");

  const res = await fetch(`${DISCORD_API}/channels/${channelId}/messages?limit=20`, {
    headers: { Authorization: `Bot ${botToken}` },
    cache: "no-store",
  });
  if (!res.ok) return null;

  const data: Array<{ id: string; embeds?: DiscordRawEmbed[] }> = await res.json();
  const match = data.find((m) => m.embeds?.[0]?.title?.includes(titleIncludes));
  return match?.id ?? null;
}
