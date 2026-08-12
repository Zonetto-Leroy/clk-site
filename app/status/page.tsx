import { getServerStatus } from "@/lib/txadmin";
import { fetchEmbedByTitle } from "@/lib/discord";
import DiscordEmbedCard from "@/app/components/DiscordEmbedCard";

const TXADMIN_EMBED_TITLE = "Status du Serveur";

export default async function StatusPage() {
  const statusChannelId = process.env.STATUS_CHANNEL_ID;
  const [status, statusEmbed] = await Promise.all([
    getServerStatus(),
    statusChannelId ? fetchEmbedByTitle(statusChannelId, TXADMIN_EMBED_TITLE) : Promise.resolve(null),
  ]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
      <h1 className="font-display text-3xl font-semibold uppercase tracking-wide">Status FiveM</h1>
      <p className="mt-2 text-foreground-muted">L&apos;état en direct du serveur California Law Keepers.</p>

      {status ? (
        <div className="mt-10 rounded-2xl border border-border bg-background-elevated p-8">
          <div className="flex items-center justify-center gap-3">
            <span
              className={`h-3 w-3 rounded-full ${status.online ? "bg-clk-success" : "bg-clk-danger"}`}
            />
            <span className="font-display text-xl font-semibold uppercase tracking-wide">
              {status.online ? "En ligne" : "Hors ligne"}
            </span>
          </div>

          {status.online && status.playerCount !== null && (
            <p className="mt-4 text-sm text-foreground-muted">
              <span className="text-foreground">{status.playerCount}</span>
              {status.playerSlots !== null ? ` / ${status.playerSlots}` : ""} joueurs connectés
            </p>
          )}
          {status.projectName && (
            <p className="mt-1 text-xs text-foreground-muted">{status.projectName}</p>
          )}
        </div>
      ) : statusEmbed ? (
        <div className="mt-10 text-left">
          <DiscordEmbedCard embed={statusEmbed} />
        </div>
      ) : (
        <div className="mt-10 rounded-2xl border border-border bg-background-elevated p-8">
          <p className="text-sm text-foreground-muted">
            Statut indisponible pour le moment — reviens un peu plus tard.
          </p>
        </div>
      )}
    </div>
  );
}
