import { NextResponse } from "next/server";
import {
  editChannelMessage,
  findMessageByEmbedTitle,
  postChannelMessage,
  type DiscordEmbed,
} from "@/lib/discord";
import { getServerStatus } from "@/lib/txadmin";

const EMBED_TITLE = "Statut du site — California Law Keepers";
const SITE_URL = "https://clk-site.vercel.app";

const COLOR_ONLINE = 0x1f8a70; // vert — clk-success
const COLOR_OFFLINE = 0xd7263d; // rouge — clk-danger
const COLOR_UNKNOWN = 0x5b6472; // gris neutre — foreground-muted

function formatUptime(ms: number): string {
  const totalMinutes = Math.floor(ms / 60_000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  const parts: string[] = [];
  if (days > 0) parts.push(`${days}j`);
  if (days > 0 || hours > 0) parts.push(`${hours}h`);
  parts.push(`${minutes}min`);
  return parts.join(" ");
}

const WHITELIST_LABELS: Record<string, string> = {
  disabled: "Désactivée",
  discordRoles: "Rôles Discord",
  discordGuild: "Membres du Discord",
  approvedLicense: "Licences approuvées",
  adminOnly: "Admins uniquement",
};

/** Liste tronquée pour rester sous la limite de 1024 caractères d'un champ d'embed. */
function formatPlayerNames(names: string[]): string {
  const shown = names.slice(0, 20);
  const label = shown.join(", ");
  const rest = names.length - shown.length;
  return rest > 0 ? `${label}, +${rest} autre${rest > 1 ? "s" : ""}` : label;
}

/**
 * Appelé périodiquement (voir vercel.json + .github/workflows) : maintient à jour un embed
 * riche dans #status, en éditant toujours le même message plutôt que d'en reposter un à chaque fois.
 */
export async function GET(request: Request) {
  if (process.env.CRON_SECRET) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return new NextResponse("Unauthorized", { status: 401 });
    }
  }

  const channelId = process.env.STATUS_CHANNEL_ID;
  if (!channelId) return NextResponse.json({ skipped: "STATUS_CHANNEL_ID manquant" });

  const fxStatus = await getServerStatus();

  const fields: NonNullable<DiscordEmbed["fields"]> = [
    { name: "Site web", value: "🟢 En ligne", inline: true },
  ];

  let color: number = COLOR_ONLINE;

  if (fxStatus) {
    fields.push({
      name: "Serveur FiveM",
      value: fxStatus.online ? "🟢 En ligne" : "🔴 Hors ligne",
      inline: true,
    });
    if (!fxStatus.online) color = COLOR_OFFLINE;

    if (fxStatus.online && fxStatus.playerCount !== null) {
      fields.push({
        name: "Joueurs connectés",
        value: `${fxStatus.playerCount}${fxStatus.playerSlots !== null ? ` / ${fxStatus.playerSlots}` : ""}`,
        inline: true,
      });
    }
    if (fxStatus.online && fxStatus.uptimeMs !== null) {
      fields.push({ name: "Uptime serveur", value: formatUptime(fxStatus.uptimeMs), inline: true });
    }
    if (fxStatus.online && fxStatus.nextRestartMs !== null) {
      const restartUnix = Math.floor((Date.now() + fxStatus.nextRestartMs) / 1000);
      fields.push({ name: "Prochain redémarrage", value: `<t:${restartUnix}:R>`, inline: true });
    }
    if (fxStatus.whitelistMode) {
      fields.push({
        name: "Liste blanche",
        value: WHITELIST_LABELS[fxStatus.whitelistMode] ?? fxStatus.whitelistMode,
        inline: true,
      });
    }
    if (fxStatus.online && fxStatus.playerNames.length > 0) {
      fields.push({ name: "Joueurs en ligne", value: formatPlayerNames(fxStatus.playerNames) });
    }
  } else {
    fields.push({ name: "Serveur FiveM", value: "⚪ Non configuré", inline: true });
    color = COLOR_UNKNOWN;
  }

  const embed: DiscordEmbed = {
    title: `🌐 ${EMBED_TITLE}`,
    url: SITE_URL,
    color,
    thumbnail: { url: `${SITE_URL}/logo.png` },
    fields,
    footer: { text: "Mis à jour automatiquement toutes les 2 minutes" },
    timestamp: new Date().toISOString(),
  };

  const existingId = await findMessageByEmbedTitle(channelId, EMBED_TITLE);
  const result = existingId
    ? await editChannelMessage(channelId, existingId, [embed])
    : await postChannelMessage(channelId, [embed]);

  return NextResponse.json({ ...result, action: existingId ? "edited" : "created" });
}
