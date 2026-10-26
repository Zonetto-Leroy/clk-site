"use client";

import { useEffect, useRef, useState } from "react";
import { X, Plus, ChevronDown } from "lucide-react";
import type { LeoRosterMember } from "@/lib/discord";
import {
  PATROL_DEPARTMENTS,
  PATROL_STATUSES,
  PATROL_STATUS_META,
  type PatrolUnit,
  type PatrolDepartment,
  type PatrolStatus,
} from "@/lib/patrolUnits";

const DEPT_STYLE: Record<PatrolDepartment, { label: string; text: string; border: string; bg: string }> = {
  LAPD: { label: "LAPD", text: "text-clk-primary", border: "border-t-clk-primary", bg: "bg-clk-primary/10" },
  LASD: { label: "LASD", text: "text-[#6b4f8a]", border: "border-t-[#6b4f8a]", bg: "bg-[#6b4f8a]/10" },
  DISPATCH: { label: "DISPATCH", text: "text-clk-gold", border: "border-t-clk-gold", bg: "bg-clk-gold/10" },
  CHP: { label: "CHP", text: "text-[#3f6b8a]", border: "border-t-[#3f6b8a]", bg: "bg-[#3f6b8a]/10" },
  AMR: { label: "AMR", text: "text-clk-danger", border: "border-t-clk-danger", bg: "bg-clk-danger/10" },
};

const STATUS_STYLE: Record<PatrolStatus, { text: string; bg: string }> = {
  service: { text: "text-clk-success", bg: "bg-clk-success/10" },
  code4: { text: "text-clk-success", bg: "bg-clk-success/10" },
  code6: { text: "text-clk-gold", bg: "bg-clk-gold/10" },
  busy: { text: "text-[#b5790f]", bg: "bg-[#b5790f]/10" },
  offline: { text: "text-foreground-muted", bg: "bg-background" },
};

function relativeTime(iso: string): string {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `il y a ${h} h`;
  return `il y a ${Math.round(h / 24)} j`;
}

async function apiSave(unit: Partial<PatrolUnit> & { callsign: string; department: PatrolDepartment }) {
  const res = await fetch("/api/patrol-units", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(unit),
  });
  if (!res.ok) throw new Error("save failed");
  const data = await res.json();
  return data.unit as PatrolUnit;
}

async function apiRemove(id: string) {
  await fetch(`/api/patrol-units?id=${encodeURIComponent(id)}`, { method: "DELETE" });
}

export default function PatrolBoard({
  initialUnits,
  canEdit,
  leoRoster,
}: {
  initialUnits: PatrolUnit[];
  canEdit: boolean;
  leoRoster: LeoRosterMember[];
}) {
  const [units, setUnits] = useState(initialUnits);
  const [, forceTick] = useState(0);
  const savingIds = useRef(new Set<string>());
  const rosterById = new Map(leoRoster.map((m) => [m.id, m]));

  // Rafraîchit les horodatages relatives ("il y a X min") sans re-fetch.
  useEffect(() => {
    const t = setInterval(() => forceTick((n) => n + 1), 30000);
    return () => clearInterval(t);
  }, []);

  // Poll léger : garde le tableau à jour si un autre agent modifie une unité.
  useEffect(() => {
    const t = setInterval(async () => {
      try {
        const res = await fetch("/api/patrol-units");
        if (!res.ok) return;
        const data = await res.json();
        setUnits((current) => {
          // N'écrase pas une unité en cours de sauvegarde locale (évite le clignotement).
          const incoming = data.units as PatrolUnit[];
          return incoming.map((u) => (savingIds.current.has(u.id) ? current.find((c) => c.id === u.id) || u : u));
        });
      } catch {
        // hors ligne / erreur réseau ponctuelle : on retente au prochain cycle
      }
    }, 15000);
    return () => clearInterval(t);
  }, []);

  async function commitUnit(id: string, patch: Partial<PatrolUnit>) {
    const current = units.find((u) => u.id === id);
    if (!current) return;
    const next = { ...current, ...patch };
    setUnits((list) => list.map((u) => (u.id === id ? next : u)));
    savingIds.current.add(id);
    try {
      await apiSave(next);
    } catch {
      // ignore — le prochain poll ré-alignera l'état si la sauvegarde a échoué
    } finally {
      savingIds.current.delete(id);
    }
  }

  async function addUnit(department: PatrolDepartment, callsign: string, members: string[], sector: string) {
    const tempId = `tmp-${Date.now()}`;
    const optimistic: PatrolUnit = {
      id: tempId,
      callsign,
      department,
      members,
      sector,
      status: "service",
      updatedAt: new Date().toISOString(),
      updatedBy: "",
    };
    setUnits((list) => [...list, optimistic]);
    try {
      const saved = await apiSave({ callsign, department, members, sector, status: "service" });
      setUnits((list) => list.map((u) => (u.id === tempId ? saved : u)));
    } catch {
      setUnits((list) => list.filter((u) => u.id !== tempId));
    }
  }

  async function removeUnit(id: string) {
    setUnits((list) => list.filter((u) => u.id !== id));
    await apiRemove(id);
  }

  const counts = PATROL_STATUSES.reduce<Record<PatrolStatus, number>>(
    (acc, s) => ({ ...acc, [s]: units.filter((u) => u.status === s).length }),
    Object.fromEntries(PATROL_STATUSES.map((s) => [s, 0])) as Record<PatrolStatus, number>
  );

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {PATROL_STATUSES.map((s) => {
          const style = STATUS_STYLE[s];
          return (
            <div key={s} className={`rounded-xl border border-border p-3 ${style.bg}`}>
              <div className={`font-display text-2xl font-semibold ${style.text}`}>{counts[s]}</div>
              <div className="mt-1 text-xs text-foreground-muted">{PATROL_STATUS_META[s].label}</div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        {PATROL_DEPARTMENTS.map((dept) => {
          const style = DEPT_STYLE[dept];
          const deptUnits = units.filter((u) => u.department === dept);
          return (
            <div key={dept} className={`overflow-hidden rounded-2xl border border-border border-t-2 bg-background-elevated ${style.border}`}>
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <span className={`font-display text-sm font-semibold uppercase tracking-wide ${style.text}`}>
                  {style.label}
                </span>
                <span className="text-xs text-foreground-muted">
                  {deptUnits.length} unité{deptUnits.length > 1 ? "s" : ""}
                </span>
              </div>

              <div>
                {deptUnits.length === 0 && (
                  <p className="px-4 py-6 text-center text-sm text-foreground-muted">
                    Aucune unité {style.label} pour le moment.
                  </p>
                )}
                {deptUnits.map((unit) => (
                  <UnitRow
                    key={unit.id}
                    unit={unit}
                    canEdit={canEdit}
                    roster={leoRoster}
                    rosterById={rosterById}
                    onChange={(patch) => commitUnit(unit.id, patch)}
                    onRemove={() => removeUnit(unit.id)}
                  />
                ))}
              </div>

              {canEdit && <AddUnitForm department={dept} roster={leoRoster} onAdd={addUnit} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function UnitRow({
  unit,
  canEdit,
  roster,
  rosterById,
  onChange,
  onRemove,
}: {
  unit: PatrolUnit;
  canEdit: boolean;
  roster: LeoRosterMember[];
  rosterById: Map<string, LeoRosterMember>;
  onChange: (patch: Partial<PatrolUnit>) => void;
  onRemove: () => void;
}) {
  const [callsign, setCallsign] = useState(unit.callsign);
  const [sector, setSector] = useState(unit.sector);
  const statusStyle = STATUS_STYLE[unit.status];

  return (
    <div className="border-b border-border px-4 py-3 last:border-b-0">
      <div className="flex items-center gap-2">
        <input
          value={callsign}
          disabled={!canEdit}
          onChange={(e) => setCallsign(e.target.value)}
          onBlur={() => callsign.trim() && callsign !== unit.callsign && onChange({ callsign: callsign.trim() })}
          className="w-28 min-w-0 rounded border border-transparent bg-transparent px-1.5 py-0.5 font-mono text-sm font-semibold outline-none hover:border-border focus:border-clk-primary/40 disabled:hover:border-transparent"
        />
        <select
          value={unit.status}
          disabled={!canEdit}
          onChange={(e) => onChange({ status: e.target.value as PatrolStatus })}
          className={`rounded-full border-none px-2.5 py-1 text-xs font-medium outline-none ${statusStyle.text} ${statusStyle.bg}`}
        >
          {PATROL_STATUSES.map((s) => (
            <option key={s} value={s}>
              {PATROL_STATUS_META[s].label}
            </option>
          ))}
        </select>
        {canEdit && (
          <button
            onClick={onRemove}
            title="Retirer l'unité"
            className="ml-auto shrink-0 rounded-lg p-1 text-foreground-muted/70 transition-colors hover:bg-clk-danger/10 hover:text-clk-danger"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="mt-2 text-xs">
        <div className="flex items-start gap-1.5">
          <span className="shrink-0 pt-0.5 uppercase tracking-wide text-foreground-muted">Membres</span>
          {canEdit ? (
            <MemberPicker
              selected={unit.members}
              roster={roster}
              placeholder={unit.legacyMembersText}
              onChange={(members) => onChange({ members })}
            />
          ) : (
            <MemberSummary unit={unit} rosterById={rosterById} />
          )}
        </div>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="flex items-baseline gap-1.5">
            <span className="uppercase tracking-wide text-foreground-muted">Secteur</span>
            <input
              value={sector}
              disabled={!canEdit}
              placeholder="—"
              onChange={(e) => setSector(e.target.value)}
              onBlur={() => sector !== unit.sector && onChange({ sector })}
              className="min-w-0 rounded border border-transparent bg-transparent px-1 py-0.5 font-mono outline-none hover:border-border focus:border-clk-primary/40 disabled:hover:border-transparent"
            />
          </span>
          <span className="ml-auto shrink-0 text-foreground-muted">{relativeTime(unit.updatedAt)}</span>
        </div>
      </div>
    </div>
  );
}

function MemberSummary({ unit, rosterById }: { unit: PatrolUnit; rosterById: Map<string, LeoRosterMember> }) {
  if (unit.members.length > 0) {
    return <span>{unit.members.map((id) => rosterById.get(id)?.displayName ?? "Membre retiré").join(", ")}</span>;
  }
  if (unit.legacyMembersText) {
    return (
      <span className="italic text-foreground-muted" title="Ancienne saisie libre, à resélectionner">
        {unit.legacyMembersText}
      </span>
    );
  }
  return <span className="text-foreground-muted">—</span>;
}

function MemberPicker({
  selected,
  roster,
  placeholder,
  onChange,
}: {
  selected: string[];
  roster: LeoRosterMember[];
  placeholder?: string;
  onChange: (ids: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onClickOutside(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [open]);

  function toggle(id: string) {
    onChange(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);
  }

  const label = selected.length > 0
    ? selected.map((id) => roster.find((m) => m.id === id)?.displayName ?? "Membre retiré").join(", ")
    : placeholder || "—";

  return (
    <div ref={wrapRef} className="relative min-w-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex min-w-0 flex-1 items-start gap-1 rounded border border-transparent px-1 py-0.5 text-left outline-none hover:border-border focus:border-clk-primary/40"
      >
        <span className="min-w-0 flex-1">{label}</span>
        <ChevronDown className="mt-0.5 h-3 w-3 shrink-0 text-foreground-muted" />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-20 mt-1 max-h-80 w-[min(340px,90vw)] overflow-y-auto rounded-lg border border-border bg-background-elevated p-1.5 shadow-lg">
          {roster.length === 0 && (
            <p className="px-2 py-3 text-center text-foreground-muted">Aucun agent LEO trouvé.</p>
          )}
          {roster.map((m) => (
            <label
              key={m.id}
              className="flex cursor-pointer items-start gap-2.5 rounded-md px-2 py-2 hover:bg-background"
            >
              <input
                type="checkbox"
                checked={selected.includes(m.id)}
                onChange={() => toggle(m.id)}
                className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-clk-primary"
              />
              {m.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.avatarUrl} alt="" className="mt-0.5 h-6 w-6 shrink-0 rounded-full" />
              ) : (
                <span className="mt-0.5 h-6 w-6 shrink-0 rounded-full bg-clk-primary" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm leading-tight">{m.displayName}</span>
                <span className="block text-[0.68rem] uppercase tracking-wide text-foreground-muted">{m.grade}</span>
              </span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

function AddUnitForm({
  department,
  roster,
  onAdd,
}: {
  department: PatrolDepartment;
  roster: LeoRosterMember[];
  onAdd: (department: PatrolDepartment, callsign: string, members: string[], sector: string) => void;
}) {
  const [callsign, setCallsign] = useState("");
  const [members, setMembers] = useState<string[]>([]);
  const [sector, setSector] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!callsign.trim()) return;
    onAdd(department, callsign.trim(), members, sector.trim());
    setCallsign("");
    setMembers([]);
    setSector("");
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2 border-t border-border bg-background px-4 py-3">
      <input
        value={callsign}
        onChange={(e) => setCallsign(e.target.value)}
        placeholder="Indicatif (ex: 7-Adam-9)"
        maxLength={24}
        className="rounded-lg border border-border bg-background-elevated px-2.5 py-1.5 text-sm outline-none placeholder:text-foreground-muted focus:border-clk-primary/40"
      />
      <div className="rounded-lg border border-border bg-background-elevated px-2.5 py-1.5 text-sm">
        <MemberPicker selected={members} roster={roster} onChange={setMembers} />
      </div>
      <input
        value={sector}
        onChange={(e) => setSector(e.target.value)}
        placeholder="Secteur"
        maxLength={40}
        className="rounded-lg border border-border bg-background-elevated px-2.5 py-1.5 text-sm outline-none placeholder:text-foreground-muted focus:border-clk-primary/40"
      />
      <button
        type="submit"
        className="flex items-center justify-center gap-1.5 rounded-lg bg-clk-primary px-3 py-1.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
      >
        <Plus className="h-3.5 w-3.5" /> Ajouter une unité
      </button>
    </form>
  );
}
