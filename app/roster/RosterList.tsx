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

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((m) => (
          <div
            key={m.id}
            className="flex items-center gap-3 rounded-xl border border-border bg-background-elevated p-3"
          >
            {m.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={m.avatarUrl} alt="" className="h-10 w-10 rounded-full" />
            ) : (
              <span className="h-10 w-10 rounded-full bg-clk-primary" />
            )}
            <div className="min-w-0">
              <div className="truncate text-sm font-medium">{m.displayName}</div>
              {m.topRole && (
                <div
                  className="truncate text-xs"
                  style={{ color: roleColorToHex(m.topRole.color) }}
                >
                  {m.topRole.name}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="mt-8 text-center text-sm text-foreground-muted">Aucun membre trouvé.</p>
      )}
    </div>
  );
}
