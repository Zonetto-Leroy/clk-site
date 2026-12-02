"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { CATEGORIES, type Astuce, type AstuceCategory } from "@/lib/astuces";
import CopyButton from "@/app/components/CopyButton";

const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/** Recherche et filtres par catégorie sur les touches et commandes. */
export default function AstucesExplorer({ astuces, isStaff }: { astuces: Astuce[]; isStaff: boolean }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<AstuceCategory | "all">("all");

  const categories = CATEGORIES.filter((c) => isStaff || c.id !== "staff");
  const q = normalize(query.trim());

  const groups = useMemo(() => {
    const visible = astuces.filter(
      (a) =>
        (category === "all" || a.category === category) &&
        (!q || normalize(`${a.command ?? ""} ${a.key ?? ""} ${a.text}`).includes(q))
    );
    return categories
      .map((c) => ({ ...c, items: visible.filter((a) => a.category === c.id) }))
      .filter((g) => g.items.length > 0);
  }, [astuces, categories, category, q]);

  return (
    <div>
      {/* Recherche */}
      <div className="relative mx-auto max-w-xl">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Chercher une touche, une commande… (ex. F6, tuyau, K9)"
          className="w-full rounded-full border border-border bg-background-elevated py-3 pl-11 pr-11 text-sm outline-none placeholder:text-foreground-muted focus:border-clk-accent/60 focus:shadow-[0_0_0_4px_rgb(122_162_247/0.12)]"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-foreground-muted hover:text-foreground"
            aria-label="Effacer la recherche"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Catégories */}
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {[{ id: "all" as const, label: "Tout" }, ...categories].map((c) => {
          const active = category === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`rounded-full border px-4 py-1.5 text-xs font-semibold uppercase tracking-wider ${
                active
                  ? "border-clk-gold/60 bg-clk-gold/15 text-clk-gold shadow-[0_0_18px_rgb(201_162_74/0.25)]"
                  : "border-border bg-white/[0.03] text-foreground-muted hover:border-clk-accent/40 hover:text-foreground"
              }`}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      {/* Résultats */}
      <div className="mt-10 space-y-10">
        {groups.length === 0 && (
          <p className="text-center text-sm text-foreground-muted">Aucun résultat pour « {query} ».</p>
        )}
        {groups.map((group) => (
          <section key={group.id} className="clk-fade-in">
            <div className="mb-4 flex items-baseline gap-3">
              <h2 className="font-display text-xl font-semibold uppercase tracking-wide">{group.label}</h2>
              {group.hint && <span className="text-xs text-foreground-muted">{group.hint}</span>}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {group.items.map((a) => (
                <div
                  key={`${a.command}-${a.text}`}
                  className={`flex items-start gap-3 rounded-xl border bg-background-elevated p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-clk-accent/40 ${
                    a.staffOnly ? "border-clk-danger/25" : "border-border"
                  }`}
                >
                  {a.key && a.key !== "—" && (
                    <kbd className="shrink-0 rounded-md border border-b-[3px] border-white/15 bg-white/[0.06] px-2 py-1 font-mono text-xs font-semibold text-clk-gold">
                      {a.key}
                    </kbd>
                  )}
                  <div className="min-w-0 flex-1">
                    {a.command && (
                      <div className="flex items-center gap-1">
                        <code className="min-w-0 break-words font-mono text-sm font-semibold text-clk-accent">{a.command}</code>
                        {!/[·<|]/.test(a.command) && <CopyButton value={a.command.split(" [")[0]} />}
                      </div>
                    )}
                    <p className="mt-0.5 text-sm text-foreground-muted">{a.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
