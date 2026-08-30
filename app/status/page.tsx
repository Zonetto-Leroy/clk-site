import { getServerStatus } from "@/lib/txadmin";
import { fetchEmbedByTitle } from "@/lib/discord";
import { parseStatusEmbed } from "@/lib/serverStatus";
import { formatDurationMs, formatRelativeFuture } from "@/lib/duration";
import ServerStatusCard from "@/app/components/ServerStatusCard";

const TXADMIN_EMBED_TITLE = "Status du Serveur";
const STATUS_BANNER = "/status-banner.png";

export default async function StatusPage() {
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

  return (
    <div className="mx-auto max-w-2xl px-4 py-24 sm:px-6">
      <div className="text-center">
        <h1 className="font-display text-3xl font-semibold uppercase tracking-wide">Status FiveM</h1>
        <p className="mt-2 text-foreground-muted">
          L&apos;état en direct du serveur California Law Keepers.
        </p>
      </div>

      <div className="mt-10">
        {online === null ? (
          <div className="rounded-2xl border border-border bg-background-elevated p-8 text-center">
            <p className="text-sm text-foreground-muted">
              Statut indisponible pour le moment — reviens un peu plus tard.
            </p>
          </div>
        ) : (
          <ServerStatusCard
            serverName="California Law Keepers"
            online={online}
            players={players}
            uptime={uptime}
            nextRestart={nextRestart}
            connectCommand={parsed.connectCommand}
            imageUrl={STATUS_BANNER}
          />
        )}
      </div>
    </div>
  );
}
