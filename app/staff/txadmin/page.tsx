import { redirect } from "next/navigation";
import { getSession, isStaff } from "@/lib/auth";
import { getServerStatus } from "@/lib/txadmin";
import { fetchEmbedByTitle } from "@/lib/discord";
import { parseStatusEmbed } from "@/lib/serverStatus";
import { formatDurationMs, formatRelativeFuture } from "@/lib/duration";
import ServerStatusCard from "@/app/components/ServerStatusCard";
import RestartButton from "./RestartButton";
import ResourcesPanel from "./ResourcesPanel";

const TXADMIN_EMBED_TITLE = "Status du Serveur";
const STATUS_BANNER = "/status-banner.png";

export default async function StaffTxAdminPage() {
  const session = await getSession();
  if (!session) redirect("/api/auth/discord/login");

  if (!isStaff(session)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
        <h1 className="font-display text-3xl font-semibold uppercase tracking-wide">Accès réservé</h1>
        <p className="mt-4 text-foreground-muted">
          Cette section est réservée à l&apos;équipe CLK.
        </p>
      </div>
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
      <div className="mb-10">
        <span className="inline-flex items-center rounded-full border border-clk-primary/40 bg-clk-primary/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-clk-primary">
          Équipe CLK
        </span>
        <h1 className="mt-4 font-display text-3xl font-semibold uppercase tracking-wide">
          Serveur FiveM (txAdmin)
        </h1>
      </div>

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
