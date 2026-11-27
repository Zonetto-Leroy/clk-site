"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import type { LeoRosterMember } from "@/lib/discord";
import type { Assignment } from "@/lib/dispatchAssignments";
import type { Call911 } from "@/lib/dispatchCalls";
import type { LivePlayer } from "@/lib/livePlayer";
import {
  PATROL_DEPARTMENTS,
  PATROL_STATUSES,
  PATROL_STATUS_META,
  type PatrolDepartment,
  type PatrolStatus,
  type PatrolUnit,
} from "@/lib/patrolUnits";
import { SECTOR_NAMES } from "@/lib/sectors";
import { firstPlayerByUnit, shortCallId, sinceShort, STATUS_SHORT } from "./mdtUtils";
import Panel from "./MdtPanel";

export type NewUnit = { callsign: string; department: PatrolDepartment; sector: string; members: string[] };

// Petit écran : Indicatif | Dpt | Statut | Affect. (position et ancienneté masquées).
const ROW_GRID = "grid-cols-[1fr_3rem_4.5rem_3.5rem] sm:grid-cols-[1fr_3.5rem_4.5rem_3rem_3.5rem_2.5rem]";

const DEPT_COLOR: Record<PatrolDepartment, string> = {
  LAPD: "#5b8def",
  LASD: "#a78bfa",
  CHP: "#e3b341",
  DISPATCH: "#b8902f",
  AMR: "#ff6b78",
};

function StatusPill({ status, editable, onChange }: { status: PatrolStatus; editable: boolean; onChange: (s: PatrolStatus) => void }) {
  const meta = PATROL_STATUS_META[status];
  const style = { color: meta.color, backgroundColor: `${meta.color}26`, borderColor: `${meta.color}66` };
  if (!editable) {
    return (
      <span className="inline-block rounded border px-1.5 py-0.5 font-mono text-[0.68rem] font-semibold" style={style}>
        {STATUS_SHORT[status]}
      </span>
    );
  }
  return (
    <select
      value={status}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => onChange(e.target.value as PatrolStatus)}
      title={meta.label}
      className="rounded border px-1 py-0.5 font-mono text-[0.68rem] font-semibold outline-none"
      style={style}
    >
      {PATROL_STATUSES.map((s) => (
        <option key={s} value={s} className="bg-background text-foreground">
          {STATUS_SHORT[s]}
        </option>
      ))}
    </select>
  );
}

function MembersChecklist({ roster, selected, onChange }: { roster: LeoRosterMember[]; selected: string[]; onChange: (ids: string[]) => void }) {
  return (
    <div className="max-h-40 overflow-y-auto rounded border border-border bg-background p-1">
      {roster.length === 0 && <p className="px-2 py-1.5 text-[0.7rem] text-foreground-muted">Aucun agent LEO trouvé.</p>}
      {roster.map((m) => (
        <label key={m.id} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-[0.72rem] hover:bg-white/5">
          <input
            type="checkbox"
            checked={selected.includes(m.id)}
            onChange={() => onChange(selected.includes(m.id) ? selected.filter((id) => id !== m.id) : [...selected, m.id])}
            className="h-3 w-3 accent-clk-gold"
          />
          <span className="min-w-0 flex-1 truncate">{m.displayName}</span>
          <span className="shrink-0 text-[0.62rem] uppercase text-foreground-muted">{m.grade}</span>
        </label>
      ))}
    </div>
  );
}

function AddUnitForm({ roster, onAdd, onCancel }: { roster: LeoRosterMember[]; onAdd: (u: NewUnit) => void; onCancel: () => void }) {
  const [callsign, setCallsign] = useState("");
  const [department, setDepartment] = useState<PatrolDepartment>("LAPD");
  const [sector, setSector] = useState("");
  const [members, setMembers] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!callsign.trim()) return setError("Indicatif requis.");
    onAdd({ callsign: callsign.trim().toUpperCase(), department, sector: sector.trim(), members });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2 border-b border-border bg-background/60 p-3">
      <div className="grid grid-cols-2 gap-2">
        <input
          value={callsign}
          onChange={(e) => {
            setCallsign(e.target.value);
            setError(null);
          }}
          placeholder="Indicatif (7-ADAM-9)"
          maxLength={24}
          autoFocus
          className="rounded border border-border bg-background px-2 py-1.5 font-mono text-xs uppercase outline-none focus:border-clk-gold/60"
        />
        <select
          value={department}
          onChange={(e) => setDepartment(e.target.value as PatrolDepartment)}
          className="rounded border border-border bg-background px-2 py-1.5 font-mono text-xs outline-none"
        >
          {PATROL_DEPARTMENTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>
      <input
        value={sector}
        onChange={(e) => setSector(e.target.value)}
        list="mdt-sectors"
        placeholder="Secteur (ex. Downtown Los Angeles)"
        maxLength={40}
        className="rounded border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-clk-gold/60"
      />
      <datalist id="mdt-sectors">
        {SECTOR_NAMES.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
      <MembersChecklist roster={roster} selected={members} onChange={setMembers} />
      {error && <p className="font-mono text-[0.7rem] text-[#ff6b78]">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" className="flex-1 rounded bg-clk-gold px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[#070d1a] hover:brightness-110">
          Mettre en service
        </button>
        <button type="button" onClick={onCancel} className="rounded border border-border px-3 py-1.5 font-mono text-xs uppercase text-foreground-muted hover:text-foreground">
          Annuler
        </button>
      </div>
    </form>
  );
}

function UnitDetail({
  unit,
  player,
  assignment,
  call,
  roster,
  canFull,
  canEdit,
  onNote,
  onMembers,
  onClearAssignment,
  onRemove,
  onClose,
}: {
  unit: PatrolUnit;
  player?: LivePlayer;
  assignment?: Assignment;
  call?: Call911;
  roster: LeoRosterMember[];
  canFull: boolean;
  canEdit: boolean;
  onNote: (note: string) => void;
  onMembers: (ids: string[]) => void;
  onClearAssignment: () => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const [note, setNote] = useState(unit.note ?? "");
  const [confirmRemove, setConfirmRemove] = useState(false);
  const rosterById = new Map(roster.map((m) => [m.id, m]));

  return (
    <div className="border-t border-border bg-background/60 p-3 text-xs">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-mono text-base font-bold tracking-wide">{unit.callsign}</p>
          <p className="text-foreground-muted">
            {unit.department} · {PATROL_STATUS_META[unit.status].label}
            {unit.sector ? ` · ${unit.sector}` : ""}
          </p>
        </div>
        <button type="button" onClick={onClose} title="Fermer" className="rounded p-1 text-foreground-muted hover:bg-white/5 hover:text-foreground">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        <dt className="text-foreground-muted">Équipage</dt>
        <dd>{unit.members.length ? unit.members.map((id) => rosterById.get(id)?.displayName ?? "Membre retiré").join(", ") : "—"}</dd>
        <dt className="text-foreground-muted">Position</dt>
        <dd className="font-mono">
          {player ? `Postal ${player.postal ?? "?"}${player.inVehicle ? ` · véhicule ${player.vehiclePlate ?? ""}` : " · à pied"}` : "Hors ligne"}
        </dd>
        <dt className="text-foreground-muted">Affectation</dt>
        <dd className="font-mono">
          {call ? `Appel #${shortCallId(call)}` : assignment ? `Postal ${assignment.postal}` : "—"}
          {assignment && canFull && (
            <button type="button" onClick={onClearAssignment} className="ml-2 font-sans text-clk-gold hover:underline">
              Libérer
            </button>
          )}
        </dd>
      </dl>

      <textarea
        value={note}
        disabled={!canEdit}
        onChange={(e) => setNote(e.target.value)}
        onBlur={() => note !== (unit.note ?? "") && onNote(note)}
        placeholder="Note de l'unité…"
        rows={2}
        maxLength={500}
        className="mt-2 w-full resize-none rounded border border-border bg-background px-2 py-1.5 outline-none placeholder:text-foreground-muted focus:border-clk-gold/60 disabled:opacity-60"
      />

      {canFull && (
        <details className="mt-2">
          <summary className="cursor-pointer font-mono text-[0.68rem] uppercase tracking-wider text-foreground-muted hover:text-foreground">
            Modifier l&apos;équipage
          </summary>
          <div className="mt-1.5">
            <MembersChecklist roster={roster} selected={unit.members} onChange={onMembers} />
          </div>
        </details>
      )}

      {canFull && (
        <button
          type="button"
          onClick={() => (confirmRemove ? onRemove() : setConfirmRemove(true))}
          onBlur={() => setConfirmRemove(false)}
          className="mt-2 font-mono text-[0.68rem] uppercase tracking-wider text-foreground-muted hover:text-[#ff6b78]"
        >
          {confirmRemove ? "Confirmer le retrait de l'unité" : "Retirer l'unité du service"}
        </button>
      )}
    </div>
  );
}

export default function MdtUnitsPanel({
  units,
  livePlayers,
  assignments,
  calls,
  roster,
  now,
  selectedId,
  onSelect,
  canFull,
  ownUnitIds,
  onStatus,
  onNote,
  onMembers,
  onClearAssignment,
  onRemove,
  onAdd,
}: {
  units: PatrolUnit[];
  livePlayers: LivePlayer[];
  assignments: Assignment[];
  calls: Call911[];
  roster: LeoRosterMember[];
  now: number;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  canFull: boolean;
  ownUnitIds: Set<string>;
  onStatus: (id: string, status: PatrolStatus) => void;
  onNote: (id: string, note: string) => void;
  onMembers: (id: string, members: string[]) => void;
  onClearAssignment: (id: string) => void;
  onRemove: (id: string) => void;
  onAdd: (unit: NewUnit) => void;
}) {
  const [filter, setFilter] = useState<PatrolDepartment | "ALL">("ALL");
  const [adding, setAdding] = useState(false);

  const players = firstPlayerByUnit(livePlayers);
  const assignmentByUnit = new Map(assignments.map((a) => [a.unitId, a]));
  const callByUnit = new Map(
    calls.filter((c) => c.status === "relayed" && c.relayedToUnitId).map((c) => [c.relayedToUnitId as string, c])
  );
  const shown = units
    .filter((u) => filter === "ALL" || u.department === filter)
    .sort((a, b) => Number(b.status !== "offline") - Number(a.status !== "offline") || a.callsign.localeCompare(b.callsign));
  const selected = units.find((u) => u.id === selectedId);

  return (
    <Panel
      title="Unités"
      right={
        <span className="flex items-center gap-2">
          <span className="text-foreground-muted">{units.filter((u) => u.status !== "offline").length} en service</span>
          {canFull && (
            <button
              type="button"
              onClick={() => setAdding((a) => !a)}
              className="flex items-center gap-1 rounded border border-clk-gold/50 px-1.5 py-0.5 text-clk-gold hover:bg-clk-gold/10"
            >
              <Plus className="h-3 w-3" /> Unité
            </button>
          )}
        </span>
      }
    >
      <div className="flex shrink-0 gap-px border-b border-border bg-border font-mono text-[0.65rem]">
        {(["ALL", ...PATROL_DEPARTMENTS] as const).map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setFilter(d)}
            className={`flex-1 px-1 py-1.5 uppercase tracking-wider ${
              filter === d ? "bg-background-elevated text-clk-gold" : "bg-background text-foreground-muted hover:text-foreground"
            }`}
          >
            {d === "ALL" ? "Tous" : d}
          </button>
        ))}
      </div>

      {adding && (
        <AddUnitForm
          roster={roster}
          onCancel={() => setAdding(false)}
          onAdd={(u) => {
            onAdd(u);
            setAdding(false);
          }}
        />
      )}

      <div className={`grid shrink-0 ${ROW_GRID} gap-2 border-b border-border px-3 py-1.5 font-mono text-[0.62rem] uppercase tracking-wider text-foreground-muted`}>
        <span>Indicatif</span>
        <span>Dpt</span>
        <span>Statut</span>
        <span className="hidden sm:block">Pos.</span>
        <span>Affect.</span>
        <span className="hidden text-right sm:block">Dep.</span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {shown.length === 0 && (
          <p className="px-3 py-6 text-center font-mono text-xs text-foreground-muted">
            {units.length === 0 ? "Aucune unité en service." : "Aucune unité pour ce département."}
          </p>
        )}
        {shown.map((unit) => {
          const player = players.get(unit.id);
          const call = callByUnit.get(unit.id);
          const assignment = assignmentByUnit.get(unit.id);
          const isSelected = unit.id === selectedId;
          const own = ownUnitIds.has(unit.id);
          return (
            <div
              key={unit.id}
              onClick={() => onSelect(isSelected ? null : unit.id)}
              className={`grid cursor-pointer ${ROW_GRID} items-center gap-2 border-b border-l-2 border-b-border/60 px-3 py-1.5 font-mono text-xs ${
                isSelected ? "border-l-clk-gold bg-white/[0.06]" : "border-l-transparent hover:bg-white/[0.03]"
              } ${unit.status === "offline" ? "opacity-50" : ""}`}
            >
              <span className="truncate font-semibold">
                {unit.callsign}
                {own && <span className="ml-1.5 text-[0.6rem] text-clk-gold">MOI</span>}
              </span>
              <span className="text-[0.68rem] font-semibold" style={{ color: DEPT_COLOR[unit.department] }}>
                {unit.department === "DISPATCH" ? "DISP" : unit.department}
              </span>
              <StatusPill status={unit.status} editable={canFull || own} onChange={(s) => onStatus(unit.id, s)} />
              <span className={`hidden sm:block ${player ? "" : "text-foreground-muted"}`}>{player?.postal ?? "—"}</span>
              <span className={call ? "text-[#ff6b78]" : assignment ? "text-clk-gold" : "text-foreground-muted"}>
                {call ? `#${shortCallId(call)}` : assignment ? assignment.postal : "—"}
              </span>
              <span className="hidden text-right text-foreground-muted sm:block">{sinceShort(unit.updatedAt, now)}</span>
            </div>
          );
        })}
      </div>

      {selected && (
        <UnitDetail
          key={selected.id}
          unit={selected}
          player={players.get(selected.id)}
          assignment={assignmentByUnit.get(selected.id)}
          call={callByUnit.get(selected.id)}
          roster={roster}
          canFull={canFull}
          canEdit={canFull || ownUnitIds.has(selected.id)}
          onNote={(note) => onNote(selected.id, note)}
          onMembers={(members) => onMembers(selected.id, members)}
          onClearAssignment={() => onClearAssignment(selected.id)}
          onRemove={() => onRemove(selected.id)}
          onClose={() => onSelect(null)}
        />
      )}
    </Panel>
  );
}
