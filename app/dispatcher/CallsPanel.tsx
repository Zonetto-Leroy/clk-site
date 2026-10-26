"use client";

import type { Call911 } from "@/lib/dispatchCalls";
import type { PatrolUnit } from "@/lib/patrolUnits";
import { distance, encodePostal } from "@/lib/postalGrid";
import type { LivePlayer } from "./DispatcherConsole";

const SERVICE_LABEL: Record<Call911["service"], string> = {
  police: "Police",
  ambulance: "Ambulance / Secours",
};

const STATUS_META: Record<Call911["status"], { label: string; color: string }> = {
  pending: { label: "En attente", color: "#d7263d" },
  relayed: { label: "Relayé", color: "#b8902f" },
  closed: { label: "Classé", color: "#5b6472" },
};

function relativeTime(iso: string): string {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  return `il y a ${Math.round(min / 60)} h`;
}

export default function CallsPanel({
  calls,
  units,
  livePlayers,
  onRelay,
  onClose,
  onChooseUnit,
}: {
  calls: Call911[];
  units: PatrolUnit[];
  livePlayers: LivePlayer[];
  onRelay: (callId: string, unitId: string | null) => void;
  onClose: (callId: string) => void;
  onChooseUnit: (call: Call911) => void;
}) {
  const active = calls.filter((c) => c.status !== "closed");
  const closed = calls.filter((c) => c.status === "closed").slice(0, 10);

  function nearestUnitId(call: Call911): string | null {
    const firstPlayerByUnit = new Map(livePlayers.filter((p) => p.unitId).map((p) => [p.unitId as string, p]));
    let best: { id: string; d: number } | null = null;
    for (const unit of units) {
      const player = firstPlayerByUnit.get(unit.id);
      if (!player) continue;
      const d = distance(call, player);
      if (!best || d < best.d) best = { id: unit.id, d };
    }
    return best?.id ?? null;
  }

  if (calls.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-background-elevated p-3 text-center text-xs text-foreground-muted">
        Aucun appel 911 pour le moment.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-background-elevated p-3">
      <h2 className="mb-2 font-display text-xs font-semibold uppercase tracking-wide text-foreground-muted">
        Appels 911
      </h2>

      <div className="flex flex-col gap-2">
        {active.map((call) => {
          const meta = STATUS_META[call.status];
          const nearest = nearestUnitId(call);
          return (
            <div key={call.id} className="rounded-lg border border-border bg-background p-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{SERVICE_LABEL[call.service]}</span>
                <span className="rounded-full px-2 py-0.5 text-[0.65rem] font-medium" style={{ color: meta.color, backgroundColor: `${meta.color}1a` }}>
                  {meta.label}
                </span>
              </div>
              <p className="mt-1 text-foreground-muted">{call.message}</p>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[0.7rem] text-foreground-muted">
                <span>{call.locationLabel}</span>
                <span className="font-mono">Postal {encodePostal(call.x, call.y)}</span>
                <span>{call.callerName}</span>
                <span>{relativeTime(call.createdAt)}</span>
              </div>

              {call.status === "relayed" && call.relayedToUnitId && (
                <p className="mt-1.5 text-[0.7rem] text-clk-gold">
                  Affecté à {units.find((u) => u.id === call.relayedToUnitId)?.callsign ?? call.relayedToUnitId} par {call.relayedBy}
                </p>
              )}
              {call.status === "relayed" && !call.relayedToUnitId && (
                <p className="mt-1.5 text-[0.7rem] text-clk-gold">Diffusé à tout le service par {call.relayedBy}</p>
              )}

              {call.status === "pending" && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={!nearest}
                    onClick={() => nearest && onRelay(call.id, nearest)}
                    className="rounded-full bg-clk-primary px-2.5 py-1 text-[0.7rem] font-medium text-white hover:opacity-90 disabled:opacity-40"
                  >
                    Affecter la plus proche
                  </button>
                  <button
                    type="button"
                    onClick={() => onChooseUnit(call)}
                    className="rounded-full border border-border px-2.5 py-1 text-[0.7rem] font-medium hover:bg-background-elevated"
                  >
                    Choisir une unité
                  </button>
                  <button
                    type="button"
                    onClick={() => onRelay(call.id, null)}
                    className="rounded-full border border-border px-2.5 py-1 text-[0.7rem] font-medium hover:bg-background-elevated"
                  >
                    Diffuser au service
                  </button>
                  <button
                    type="button"
                    onClick={() => onClose(call.id)}
                    className="ml-auto rounded-full px-2.5 py-1 text-[0.7rem] font-medium text-foreground-muted hover:text-clk-danger"
                  >
                    Classer sans suite
                  </button>
                </div>
              )}
              {call.status === "relayed" && (
                <div className="mt-2">
                  <button
                    type="button"
                    onClick={() => onClose(call.id)}
                    className="rounded-full px-2.5 py-1 text-[0.7rem] font-medium text-foreground-muted hover:text-clk-danger"
                  >
                    Classer sans suite
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {closed.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer text-[0.7rem] font-medium uppercase tracking-wide text-foreground-muted">
            Historique ({closed.length})
          </summary>
          <div className="mt-2 flex flex-col gap-1.5">
            {closed.map((call) => (
              <div key={call.id} className="rounded-lg bg-background px-2.5 py-1.5 text-[0.7rem] text-foreground-muted">
                {SERVICE_LABEL[call.service]} — {call.message} — {relativeTime(call.createdAt)}
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
