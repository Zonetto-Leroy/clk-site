import { NextResponse } from "next/server";
import { getServerStatus } from "@/lib/txadmin";
import { fetchEmbedByTitle } from "@/lib/discord";
import { parseStatusEmbed } from "@/lib/serverStatus";
import { formatDurationMs, formatRelativeFuture } from "@/lib/duration";

const TXADMIN_EMBED_TITLE = "Status du Serveur";

/** Même donnée que la page publique /status, en JSON — consommé par l'appli desktop. */
export async function GET() {
  const statusChannelId = process.env.STATUS_CHANNEL_ID;
  const [directStatus, embed] = await Promise.all([
    getServerStatus(),
    statusChannelId ? fetchEmbedByTitle(statusChannelId, TXADMIN_EMBED_TITLE) : Promise.resolve(null),
  ]);
  const parsed = parseStatusEmbed(embed);

  const online = directStatus?.online ?? parsed.online;
  const players =
    directStatus?.playerCount != null
      ? `${directStatus.playerCount}${directStatus.playerSlots != null ? ` / ${directStatus.playerSlots}` : ""}`
      : parsed.players;
  const uptime = directStatus?.uptimeMs != null ? formatDurationMs(directStatus.uptimeMs) : parsed.uptime;
  const nextRestart =
    directStatus?.nextRestartMs != null ? formatRelativeFuture(directStatus.nextRestartMs) : parsed.nextRestart;

  // connectCommand toujours null : l'adresse du serveur reste réservée aux membres (Discord) et au staff.
  return NextResponse.json({ online, players, uptime, nextRestart, connectCommand: null });
}
