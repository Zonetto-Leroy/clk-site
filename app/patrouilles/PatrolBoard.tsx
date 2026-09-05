"use client";

import { useEffect, useRef, useState } from "react";
import { X, Plus } from "lucide-react";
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
  LASD: { label: "LASD", text: "text-clk-gold", border: "border-t-clk-gold", bg: "bg-clk-gold/10" },
  CHP: { label: "CHP", text: "text-[#3f6b8a]", border: "border-t-[#3f6b8a]", bg: "bg-[#3f6b8a]/10" },
};

const STATUS_STYLE: Record<PatrolStatus, { text: string; bg: string }> = {
  service: { text: "text-clk-success", bg: "bg-clk-success/10" },
  busy: { text: "text-[#b5790f]", bg: "bg-[#b5790f]/10" },
  intervention: { text: "text-clk-danger", bg: "bg-clk-danger/10" },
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
}: {
  initialUnits: PatrolUnit[];
  canEdit: boolean;
}) {
  const [units, setUnits] = useState(initialUnits);
  const [, forceTick] = useState(0);
  const savingIds = useRef(new Set<string>());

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

  async function addUnit(department: PatrolDepartment, callsign: string, members: string, sector: string) {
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
    { service: 0, busy: 0, intervention: 0, offline: 0 }
  );

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(["service", "intervention", "busy", "offline"] as PatrolStatus[]).map((s) => {
          const style = STATUS_STYLE[s];
          const meta = PATROL_STATUS_META[s];
          return (
            <div key={s} className={`rounded-xl border border-border p-3 ${style.bg}`}>
              <div className={`font-display text-2xl font-semibold ${style.text}`}>{counts[s]}</div>
              <div className="mt-1 text-xs text-foreground-muted">
                {meta.label} · <span className="font-mono">{meta.code}</span>
              </div>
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
                    onChange={(patch) => commitUnit(unit.id, patch)}
                    onRemove={() => removeUnit(unit.id)}
                  />
                ))}
              </div>

              {canEdit && <AddUnitForm department={dept} onAdd={addUnit} />}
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
  onChange,
  onRemove,
}: {
  unit: PatrolUnit;
  canEdit: boolean;
  onChange: (patch: Partial<PatrolUnit>) => void;
  onRemove: () => void;
}) {
  const [callsign, setCallsign] = useState(unit.callsign);
  const [members, setMembers] = useState(unit.members);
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
              {PATROL_STATUS_META[s].code} {PATROL_STATUS_META[s].label}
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

      <div className="mt-1.5 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs">
        <span className="flex items-baseline gap-1.5">
          <span className="uppercase tracking-wide text-foreground-muted">Membres</span>
          <input
            value={members}
            disabled={!canEdit}
            placeholder="—"
            onChange={(e) => setMembers(e.target.value)}
            onBlur={() => members !== unit.members && onChange({ members })}
            className="min-w-0 rounded border border-transparent bg-transparent px-1 py-0.5 outline-none hover:border-border focus:border-clk-primary/40 disabled:hover:border-transparent"
          />
        </span>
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
  );
}

function AddUnitForm({
  department,
  onAdd,
}: {
  department: PatrolDepartment;
  onAdd: (department: PatrolDepartment, callsign: string, members: string, sector: string) => void;
}) {
  const [callsign, setCallsign] = useState("");
  const [members, setMembers] = useState("");
  const [sector, setSector] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!callsign.trim()) return;
    onAdd(department, callsign.trim(), members.trim(), sector.trim());
    setCallsign("");
    setMembers("");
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
      <input
        value={members}
        onChange={(e) => setMembers(e.target.value)}
        placeholder="Membres"
        maxLength={80}
        className="rounded-lg border border-border bg-background-elevated px-2.5 py-1.5 text-sm outline-none placeholder:text-foreground-muted focus:border-clk-primary/40"
      />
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
