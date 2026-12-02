import { redirect } from "next/navigation";
import { getSession, isStaff } from "@/lib/auth";
import { getServerStatus } from "@/lib/txadmin";
import { fetchEmbedByTitle } from "@/lib/discord";
import { parseStatusEmbed } from "@/lib/serverStatus";
import { formatDurationMs, formatRelativeFuture } from "@/lib/duration";
import ServerStatusCard from "@/app/components/ServerStatusCard";
import RestartButton from "./RestartButton";
import ResourcesPanel from "./ResourcesPanel";
import AccessDenied from "@/app/components/AccessDenied";
import PageHeader from "@/app/components/PageHeader";

const TXADMIN_EMBED_TITLE = "Status du Serveur";
const STATUS_BANNER = "/status-banner.png";

export default async function StaffTxAdminPage() {
  const session = await getSession();
  if (!session) redirect("/api/auth/discord/login");

  if (!isStaff(session)) {
    return (
      <AccessDenied>
          Cette section est réservée à l&apos;équipe CLK.
        </AccessDenied>
    );
  }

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
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <PageHeader
        align="left"
        eyebrow="Équipe CLK"
        eyebrowTone="accent"
        accent="county"
        title={<>Serveur FiveM (txAdmin)</>}
        className="mb-10"
      />

      <section className="mb-10">
        {online === null ? (
          <div className="rounded-2xl border border-border bg-background-elevated p-5">
            <p className="text-sm text-foreground-muted">
              Statut indisponible — vérifie que <code>TXADMIN_URL</code>, <code>TXADMIN_USERNAME</code> et{" "}
              <code>TXADMIN_PASSWORD</code> sont configurés, ou que <code>STATUS_CHANNEL_ID</code> pointe vers
              le bon salon.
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

        <div className="mt-4">
          <RestartButton />
        </div>
      </section>

      <section>
        <h2 className="mb-4 font-display text-lg font-semibold uppercase tracking-wide">Ressources</h2>
        <ResourcesPanel />
      </section>
    </div>
  );
}
