import { Users, Radio, Sparkles } from "lucide-react";
import { fetchGuildStats } from "@/lib/discord";

export default async function ServerStats() {
  const stats = await fetchGuildStats();
  if (!stats) return null;

  const items = [
    { label: "Membres", value: stats.memberCount, icon: Users },
    { label: "En ligne", value: stats.onlineCount, icon: Radio },
    { label: "Boosts", value: stats.boostCount, icon: Sparkles },
  ];

  return (
    <div className="border-b border-border bg-background-elevated">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-10 px-4 py-6 sm:justify-between sm:px-6">
        {items.map(({ label, value, icon: Icon }) => (
          <div key={label} className="flex items-center gap-3">
            <Icon className="h-6 w-6 text-clk-danger" strokeWidth={1.75} />
            <div>
              <div className="font-display text-xl font-bold">{value.toLocaleString("fr-FR")}</div>
              <div className="text-xs uppercase tracking-wide text-foreground-muted">{label}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
