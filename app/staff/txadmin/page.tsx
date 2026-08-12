import { redirect } from "next/navigation";
import { getSession, isStaff } from "@/lib/auth";
import { getServerStatus } from "@/lib/txadmin";
import { fetchEmbedByTitle } from "@/lib/discord";
import DiscordEmbedCard from "@/app/components/DiscordEmbedCard";
import RestartButton from "./RestartButton";
import ResourcesPanel from "./ResourcesPanel";

const TXADMIN_EMBED_TITLE = "Status du Serveur";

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
  const [status, statusEmbed] = await Promise.all([
    getServerStatus(),
    statusChannelId ? fetchEmbedByTitle(statusChannelId, TXADMIN_EMBED_TITLE) : Promise.resolve(null),
  ]);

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

      <section className="mb-10 rounded-2xl border border-border bg-background-elevated p-5">
        {status ? (
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
            <div className="flex items-center gap-2">
              <span
                className={`h-2.5 w-2.5 rounded-full ${status.online ? "bg-clk-success" : "bg-clk-danger"}`}
              />
              <span className="text-sm font-semibold">{status.online ? "En ligne" : "Hors ligne"}</span>
            </div>
            {status.projectName && (
              <div className="text-sm text-foreground-muted">
                Projet : <span className="text-foreground">{status.projectName}</span>
              </div>
            )}
            {status.playerCount !== null && (
              <div className="text-sm text-foreground-muted">
                Joueurs :{" "}
                <span className="text-foreground">
                  {status.playerCount}
                  {status.playerSlots !== null ? ` / ${status.playerSlots}` : ""}
                </span>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-foreground-muted">
            Statut indisponible — vérifie que <code>TXADMIN_URL</code> et <code>TXADMIN_API_TOKEN</code>{" "}
            sont configurés (et que <code>TXHOST_API_TOKEN</code> correspond côté serveur FiveM).
          </p>
        )}

        <div className="mt-4">
          <RestartButton />
        </div>
      </section>

      {statusChannelId && (
        <section className="mb-10">
          <h2 className="mb-3 font-display text-lg font-semibold uppercase tracking-wide">
            Statut (#status)
          </h2>
          {statusEmbed ? (
            <DiscordEmbedCard embed={statusEmbed} />
          ) : (
            <p className="text-sm text-foreground-muted">Aucun embed trouvé dans ce salon.</p>
          )}
        </section>
      )}

      <section>
        <h2 className="mb-4 font-display text-lg font-semibold uppercase tracking-wide">Ressources</h2>
        <ResourcesPanel />
      </section>
    </div>
  );
}
