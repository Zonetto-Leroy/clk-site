import { Users, Clock, RotateCw } from "lucide-react";
import CopyButton from "./CopyButton";

export type ServerStatusCardProps = {
  serverName?: string;
  online: boolean;
  players?: string | null;
  uptime?: string | null;
  nextRestart?: string | null;
  connectCommand?: string | null;
  imageUrl?: string | null;
};

export default function ServerStatusCard({
  serverName,
  online,
  players,
  uptime,
  nextRestart,
  connectCommand,
  imageUrl,
}: ServerStatusCardProps) {
  const stats = [
    players ? { icon: Users, label: "Joueurs", value: players } : null,
    uptime ? { icon: Clock, label: "Temps d'éveil", value: uptime } : null,
    nextRestart ? { icon: RotateCw, label: "Prochain redémarrage", value: nextRestart } : null,
  ].filter((s): s is NonNullable<typeof s> => s !== null);

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-background-elevated">
      {imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl} alt="" className="h-48 w-full object-cover" />
      )}

      <div className="p-6 sm:p-8">
        {serverName && (
          <div className="text-center font-display text-sm font-semibold uppercase tracking-widest text-foreground-muted">
            {serverName}
          </div>
        )}
        <div className="mt-2 flex items-center justify-center gap-3">
          <span className={`h-3 w-3 rounded-full ${online ? "bg-clk-success" : "bg-clk-danger"}`} />
          <span className="font-display text-xl font-semibold uppercase tracking-wide">
            {online ? "En ligne" : "Hors ligne"}
          </span>
        </div>

        {stats.length > 0 && (
          <div className={`mt-8 grid gap-4 ${stats.length === 1 ? "" : stats.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
            {stats.map((stat) => (
              <div key={stat.label} className="rounded-xl border border-border p-4 text-center">
                <stat.icon className="mx-auto h-5 w-5 text-foreground-muted" />
                <div className="mt-2 text-lg font-semibold">{stat.value}</div>
                <div className="text-xs text-foreground-muted">{stat.label}</div>
              </div>
            ))}
          </div>
        )}

        {connectCommand && online && (
          <div className="mt-8">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-foreground-muted">
              Rejoindre (touche F8 en jeu)
            </div>
            <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background px-4 py-2">
              <code className="truncate font-mono text-sm">{connectCommand}</code>
              <CopyButton value={connectCommand} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
