import changelogData from "@/lib/changelog.json";

type ChangelogEntry = { hash: string; date: string; message: string };

const changelog = changelogData as ChangelogEntry[];

export default function ChangelogSection() {
  if (changelog.length === 0) return null;

  const groups = new Map<string, ChangelogEntry[]>();
  for (const entry of changelog) {
    if (!groups.has(entry.date)) groups.set(entry.date, []);
    groups.get(entry.date)!.push(entry);
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h2 className="clk-title text-center font-display text-3xl font-bold uppercase tracking-wide">
        Dernières mises à jour du site
      </h2>
      <p className="mx-auto mt-2 max-w-xl text-center text-sm text-foreground-muted">
        Le site est amélioré en continu — voici les derniers changements.
      </p>

      <div className="mt-10 space-y-6">
        {[...groups.entries()].map(([date, entries]) => (
          <div key={date} className="flex gap-4">
            <div className="w-20 shrink-0 pt-0.5 text-right text-xs font-semibold uppercase tracking-wide text-foreground-muted">
              {new Date(date).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
            </div>
            <div className="min-w-0 flex-1 space-y-2 border-l border-border pl-4">
              {entries.map((entry) => (
                <p key={entry.hash} className="text-sm text-foreground-muted">
                  {entry.message}
                </p>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
