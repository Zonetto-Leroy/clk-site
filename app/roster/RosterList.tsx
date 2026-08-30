"use client";

import { useMemo, useState } from "react";
import type { RosterMember } from "@/lib/discord";
import { roleColorToHex } from "@/lib/discord";

export default function RosterList({ members }: { members: RosterMember[] }) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) => m.displayName.toLowerCase().includes(q));
  }, [members, query]);

  // Regroupe par rôle le plus haut, dans l'ordre où il apparaît (les membres arrivent déjà
  // triés par position de rôle) — reproduit l'affichage par rôle du panneau membres Discord.
  const groups = useMemo(() => {
    const map = new Map<
      string,
      { id: string; name: string; color: number | null; members: RosterMember[] }
    >();
    for (const m of filtered) {
      const key = m.topRole?.id ?? "none";
      if (!map.has(key)) {
        map.set(key, {
          id: key,
          name: m.topRole?.name ?? "Sans grade",
          color: m.topRole?.color ?? null,
          members: [],
        });
      }
      map.get(key)!.members.push(m);
    }
    return Array.from(map.values());
  }, [filtered]);

  return (
    <div>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Rechercher un membre…"
        className="w-full rounded-full border border-border bg-background-elevated px-4 py-2 text-sm outline-none placeholder:text-foreground-muted focus:border-clk-danger/60"
      />

      <p className="mt-3 text-xs text-foreground-muted">
        {filtered.length} membre{filtered.length > 1 ? "s" : ""}
      </p>

      <div className="mt-6 space-y-8">
        {groups.map((group) => {
          const hex = group.color ? roleColorToHex(group.color) : "#99a1af";
          return (
            <div key={group.id}>
              <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: hex }} />
                <span style={group.color ? { color: hex } : undefined}>{group.name}</span>
                <span className="text-xs font-normal text-foreground-muted">{group.members.length}</span>
              </h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {group.members.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center gap-3 rounded-xl border border-border bg-background-elevated p-3 pl-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                    style={{ borderLeft: `3px solid ${hex}` }}
                  >
                    {m.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.avatarUrl} alt="" className="h-10 w-10 shrink-0 rounded-full" />
                    ) : (
                      <span className="h-10 w-10 shrink-0 rounded-full bg-clk-primary" />
                    )}
                    <div className="min-w-0 truncate text-sm font-medium">{m.displayName}</div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <p className="mt-8 text-center text-sm text-foreground-muted">Aucun membre trouvé.</p>
      )}
    </div>
  );
}
