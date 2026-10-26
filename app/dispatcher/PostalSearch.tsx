"use client";

import { useMemo, useState } from "react";
import type { PatrolUnit } from "@/lib/patrolUnits";
import { PATROL_STATUS_META } from "@/lib/patrolUnits";
import { decodePostal, distance, isValidPostalFormat, searchPostals } from "@/lib/postalGrid";
import type { LivePlayer } from "./DispatcherConsole";

export default function PostalSearch({
  units,
  livePlayers,
  onAssign,
  initialPostal,
}: {
  units: PatrolUnit[];
  livePlayers: LivePlayer[];
  onAssign: (unitId: string, postal: string) => void;
  /** Postal pré-rempli (ex: depuis "Choisir une unité" sur un appel). Monter ce composant avec
   * une `key` différente à chaque pré-remplissage pour qu'il soit repris en compte. */
  initialPostal?: string;
}) {
  const [query, setQuery] = useState(initialPostal ?? "");
  const [activePostal, setActivePostal] = useState<string | null>(
    initialPostal && isValidPostalFormat(initialPostal) ? initialPostal : null
  );

  const suggestions = query && !activePostal ? searchPostals(query) : [];
  const target = activePostal ? decodePostal(activePostal) : null;

  const ranked = useMemo(() => {
    if (!target) return [];
    const firstPlayerByUnit = new Map(
      livePlayers.filter((p) => p.unitId).map((p) => [p.unitId as string, p])
    );
    return units
      .map((unit) => {
        const player = firstPlayerByUnit.get(unit.id);
        if (!player) return { unit, distance: null as number | null };
        return { unit, distance: distance(target, player) };
      })
      .sort((a, b) => {
        if (a.distance === null) return 1;
        if (b.distance === null) return -1;
        return a.distance - b.distance;
      });
  }, [target, units, livePlayers]);

  function pick(postal: string) {
    setActivePostal(postal);
    setQuery(postal);
  }

  function clear() {
    setActivePostal(null);
    setQuery("");
  }

  return (
    <div className="rounded-xl border border-border bg-background-elevated p-3">
      <h2 className="mb-2 font-display text-xs font-semibold uppercase tracking-wide text-foreground-muted">
        Recherche postal
      </h2>

      <div className="relative">
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value.toUpperCase());
            setActivePostal(null);
          }}
          placeholder="ex : B27"
          maxLength={3}
          className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 font-mono text-sm outline-none placeholder:text-foreground-muted focus:border-clk-primary/40"
        />
        {query && (
          <button type="button" onClick={clear} className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-foreground-muted hover:text-foreground">
            Effacer
          </button>
        )}

        {suggestions.length > 0 && (
          <div className="absolute left-0 top-full z-20 mt-1 w-full rounded-lg border border-border bg-background-elevated p-1 shadow-lg">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => pick(s)}
                className="block w-full rounded-md px-2 py-1.5 text-left font-mono text-sm hover:bg-background"
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      {query && !activePostal && isValidPostalFormat(query) && (
        <button
          type="button"
          onClick={() => pick(query)}
          className="mt-2 w-full rounded-lg bg-clk-primary px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
        >
          Centrer sur {query}
        </button>
      )}

      {query && !isValidPostalFormat(query) && !activePostal && suggestions.length === 0 && (
        <p className="mt-2 text-xs text-foreground-muted">Postal inconnu.</p>
      )}

      {activePostal && (
        <div className="mt-3">
          <p className="mb-2 text-xs font-medium text-foreground-muted">
            Unités les plus proches de <span className="font-mono font-semibold text-foreground">{activePostal}</span>
          </p>
          <div className="flex flex-col gap-1.5">
            {ranked.slice(0, 6).map(({ unit, distance: d }) => {
              const meta = PATROL_STATUS_META[unit.status];
              return (
                <div key={unit.id} className="flex items-center justify-between gap-2 rounded-lg bg-background px-2.5 py-1.5 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold">{unit.callsign}</span>
                    <span style={{ color: meta.color }}>{meta.label}</span>
                    <span className="text-foreground-muted">{d !== null ? `~${Math.round(d)} m` : "position inconnue"}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAssign(unit.id, activePostal)}
                    className="shrink-0 rounded-full bg-clk-primary px-2.5 py-1 text-[0.7rem] font-medium text-white hover:opacity-90"
                  >
                    Affecter
                  </button>
                </div>
              );
            })}
            {ranked.length === 0 && <p className="text-xs text-foreground-muted">Aucune unité enregistrée.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
