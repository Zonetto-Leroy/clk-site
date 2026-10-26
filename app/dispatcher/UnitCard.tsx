"use client";

import { useEffect, useRef, useState } from "react";
import type { LeoRosterMember } from "@/lib/discord";
import type { PatrolUnit, PatrolStatus } from "@/lib/patrolUnits";
import type { Assignment } from "@/lib/dispatchAssignments";
import { PATROL_STATUSES, PATROL_STATUS_META } from "@/lib/patrolUnits";
import type { LivePlayer } from "./DispatcherConsole";

const DEPT_LABEL: Record<PatrolUnit["department"], string> = {
  LAPD: "LAPD",
  LASD: "LASD",
  CHP: "CHP",
  DISPATCH: "DISPATCH",
  AMR: "AMR",
};

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

export default function UnitCard({
  unit,
  matchedPlayers,
  assignment,
  leoRoster,
  selected,
  onSelect,
  onStatusChange,
  onNoteChange,
  onClearAssignment,
}: {
  unit: PatrolUnit;
  matchedPlayers: LivePlayer[];
  assignment?: Assignment;
  leoRoster: LeoRosterMember[];
  selected: boolean;
  onSelect: () => void;
  onStatusChange: (status: PatrolStatus) => void;
  onNoteChange: (note: string) => void;
  onClearAssignment: () => void;
}) {
  const [note, setNote] = useState(unit.note ?? "");
  const ref = useRef<HTMLDivElement>(null);
  const statusMeta = PATROL_STATUS_META[unit.status];
  const rosterById = new Map(leoRoster.map((m) => [m.id, m]));

  useEffect(() => {
    if (selected) ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [selected]);

  const primaryPlayer = matchedPlayers[0];
  let location: string;
  if (!primaryPlayer) {
    location = "Position inconnue (hors-ligne)";
  } else if (primaryPlayer.postal) {
    location = `Postal ${primaryPlayer.postal}`;
  } else {
    location = `${primaryPlayer.x.toFixed(0)}, ${primaryPlayer.y.toFixed(0)}`;
  }

  return (
    <div
      ref={ref}
      onClick={onSelect}
      className={`cursor-pointer rounded-xl border p-3 transition-colors ${
        selected ? "border-clk-danger bg-clk-danger/5" : "border-border bg-background-elevated hover:border-clk-primary/30"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-sm font-bold">{unit.callsign}</span>
          <span className="rounded-full border border-border px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-foreground-muted">
            {DEPT_LABEL[unit.department]}
          </span>
        </div>
        <select
          value={unit.status}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => onStatusChange(e.target.value as PatrolStatus)}
          className="rounded-full border-none px-2 py-1 text-[0.7rem] font-medium outline-none"
          style={{ color: statusMeta.color, backgroundColor: `${statusMeta.color}1a` }}
        >
          {PATROL_STATUSES.map((s) => (
            <option key={s} value={s}>
              {PATROL_STATUS_META[s].label}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-foreground-muted">
        <span>{location}</span>
        <span>
          Effectif {unit.members.length > 0 ? `${matchedPlayers.length}/${unit.members.length}` : "—"}
        </span>
      </div>

      {unit.members.length > 0 && (
        <div className="mt-1 text-xs text-foreground-muted">
          {unit.members.map((id) => rosterById.get(id)?.displayName ?? "Membre retiré").join(", ")}
        </div>
      )}

      {assignment && (
        <div className="mt-2 flex items-center justify-between rounded-lg bg-clk-gold/10 px-2.5 py-1.5 text-xs text-clk-gold">
          <span>
            Affecté à <span className="font-mono font-semibold">{assignment.postal}</span> — {formatTime(assignment.assignedAt)}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClearAssignment();
            }}
            className="font-semibold hover:underline"
          >
            Libérer
          </button>
        </div>
      )}

      <textarea
        value={note}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => setNote(e.target.value)}
        onBlur={() => note !== (unit.note ?? "") && onNoteChange(note)}
        placeholder="Note…"
        rows={2}
        maxLength={500}
        className="mt-2 w-full resize-none rounded-lg border border-border bg-background px-2 py-1.5 text-xs outline-none placeholder:text-foreground-muted focus:border-clk-primary/40"
      />
    </div>
  );
}
