"use client";

import { useState } from "react";
import { Radio } from "lucide-react";
import type { Call911 } from "@/lib/dispatchCalls";
import type { LivePlayer } from "@/lib/livePlayer";
import { PATROL_STATUS_META, type PatrolUnit } from "@/lib/patrolUnits";
import { encodePostal } from "@/lib/postalGrid";
import { clock, nearestAvailableUnit, radioCallLabel, shortCallId, sinceShort } from "./mdtUtils";
import Panel from "./MdtPanel";

const NATURE: Record<Call911["service"], string> = { police: "POLICE", ambulance: "MÉDICAL" };
const STATE: Record<Call911["status"], { label: string; color: string }> = {
  pending: { label: "EN ATTENTE", color: "#ff4d5e" },
  relayed: { label: "AFFECTÉ", color: "#e3b341" },
  closed: { label: "CLÔTURÉ", color: "#7d8aa3" },
};

const isAvailable = (u: PatrolUnit) => PATROL_STATUS_META[u.status].available;

function CallDetail({
  call,
  units,
  livePlayers,
  canFull,
  onRelay,
  onClose,
  onLocate,
}: {
  call: Call911;
  units: PatrolUnit[];
  livePlayers: LivePlayer[];
  canFull: boolean;
  onRelay: (unitId: string | null) => void;
  onClose: () => void;
  onLocate: () => void;
}) {
  const [unitId, setUnitId] = useState("");
  const nearest = nearestAvailableUnit(call, units, livePlayers, isAvailable);
  const assigned = units.find((u) => u.id === call.relayedToUnitId);
  const postal = encodePostal(call.x, call.y);
  const radio = radioCallLabel(call);

  return (
    <div className="border-t border-border bg-background/60 p-3 text-xs">
      <div className="flex items-baseline justify-between gap-2 font-mono">
        <span className="text-base font-bold">#{shortCallId(call)} · {NATURE[call.service]}</span>
        <span style={{ color: STATE[call.status].color }}>{STATE[call.status].label}</span>
      </div>
      {radio && (
        <p className="mt-2 rounded border px-2 py-1.5 font-mono text-[0.7rem] font-semibold" style={{ borderColor: radio.color, color: radio.color }}>
          <Radio className="mr-1.5 inline h-3.5 w-3.5 align-[-2px]" strokeWidth={1.5} />Appel vocal tRadio · {radio.text}
        </p>
      )}
      {call.message && (
        <p className="mt-2 whitespace-pre-wrap rounded border border-border bg-background px-2 py-1.5 leading-relaxed">{call.message}</p>
      )}
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        <dt className="text-foreground-muted">Lieu</dt>
        <dd>
          {/* locationLabel (clk-dispatch) est un nom de rue de Los Santos : on n'affiche que le postal CLK. */}
          <span className="font-mono">Postal {postal}</span>
          {canFull && (
            <button type="button" onClick={onLocate} className="ml-2 text-clk-gold hover:underline">
              Unités proches
            </button>
          )}
        </dd>
        <dt className="text-foreground-muted">Appelant</dt>
        <dd>
          {call.callerName}
          {call.callerNumber && <span className="ml-2 font-mono text-foreground-muted">{call.callerNumber}</span>}
        </dd>
        <dt className="text-foreground-muted">Reçu</dt>
        <dd className="font-mono">{clock(new Date(call.createdAt).getTime())}</dd>
        {call.status === "relayed" && (
          <>
            <dt className="text-foreground-muted">Affecté</dt>
            <dd>
              {assigned ? <span className="font-mono font-semibold">{assigned.callsign}</span> : "Diffusé à tout le service"} par {call.relayedBy}
            </dd>
          </>
        )}
      </dl>

      {canFull && call.status !== "closed" && (
        <div className="mt-3 flex flex-col gap-2 font-mono">
          {call.status === "pending" && (
            <>
              <button
                type="button"
                disabled={!nearest}
                onClick={() => nearest && onRelay(nearest.unit.id)}
                className="rounded bg-clk-gold px-2 py-1.5 text-[0.7rem] font-semibold uppercase tracking-wider text-[#070d1a] hover:brightness-110 disabled:opacity-40"
              >
                {nearest ? `Affecter ${nearest.unit.callsign} (~${Math.round(nearest.meters)} m)` : "Aucune unité dispo localisée"}
              </button>
              <div className="flex gap-2">
                <select
                  value={unitId}
                  onChange={(e) => setUnitId(e.target.value)}
                  className="min-w-0 flex-1 rounded border border-border bg-background px-2 py-1.5 text-[0.7rem] outline-none"
                >
                  <option value="">Choisir une unité…</option>
                  {units
                    .filter((u) => u.status !== "offline")
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.callsign} · {PATROL_STATUS_META[u.status].label}
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  disabled={!unitId}
                  onClick={() => onRelay(unitId)}
                  className="rounded border border-clk-gold/60 px-2 py-1.5 text-[0.7rem] uppercase text-clk-gold hover:bg-clk-gold/10 disabled:opacity-40"
                >
                  Affecter
                </button>
              </div>
              <button
                type="button"
                onClick={() => onRelay(null)}
                className="rounded border border-border px-2 py-1.5 text-[0.7rem] uppercase text-foreground-muted hover:text-foreground"
              >
                Diffuser à tout le service
              </button>
            </>
          )}
          <button type="button" onClick={onClose} className="text-left text-[0.7rem] uppercase text-foreground-muted hover:text-[#ff6b78]">
            Clôturer l&apos;appel
          </button>
        </div>
      )}
    </div>
  );
}

export default function MdtCallsPanel({
  calls,
  units,
  livePlayers,
  now,
  selectedId,
  onSelect,
  canFull,
  onRelay,
  onClose,
  onLocate,
}: {
  calls: Call911[];
  units: PatrolUnit[];
  livePlayers: LivePlayer[];
  now: number;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  canFull: boolean;
  onRelay: (callId: string, unitId: string | null) => void;
  onClose: (callId: string) => void;
  onLocate: (call: Call911) => void;
}) {
  const active = calls
    .filter((c) => c.status !== "closed")
    .sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending") || b.createdAt.localeCompare(a.createdAt));
  const closed = calls.filter((c) => c.status === "closed").slice(0, 10);
  const selected = calls.find((c) => c.id === selectedId);
  const pending = active.filter((c) => c.status === "pending").length;

  return (
    <Panel
      title="Appels 911"
      className="min-h-0 flex-1"
      right={
        <span className={pending ? "animate-pulse font-semibold text-[#ff4d5e]" : "text-foreground-muted"}>
          {pending ? `${pending} en attente` : `${active.length} actif${active.length > 1 ? "s" : ""}`}
        </span>
      }
    >
      <div className="min-h-0 flex-1 overflow-y-auto">
        {active.length === 0 && <p className="px-3 py-6 text-center font-mono text-xs text-foreground-muted">Aucun appel en cours.</p>}
        {active.map((call) => {
          const state = STATE[call.status];
          const radio = radioCallLabel(call);
          const isSelected = call.id === selectedId;
          return (
            <div
              key={call.id}
              onClick={() => onSelect(isSelected ? null : call.id)}
              className={`cursor-pointer border-b border-l-2 border-b-border/60 px-3 py-2 text-xs ${
                isSelected ? "bg-white/[0.06]" : "hover:bg-white/[0.03]"
              }`}
              style={{ borderLeftColor: state.color }}
            >
              <div className="flex items-center gap-2 font-mono">
                <span className="font-bold">#{shortCallId(call)}</span>
                <span className="text-foreground-muted">{clock(new Date(call.createdAt).getTime(), false)}</span>
                <span className="font-semibold">{NATURE[call.service]}</span>
                {radio && <Radio className="h-3.5 w-3.5" strokeWidth={1.5} style={{ color: radio.color }} aria-label={radio.text} />}
                <span className="ml-auto text-[0.65rem] font-semibold" style={{ color: state.color }}>
                  {state.label}
                </span>
              </div>
              <p className="mt-0.5 truncate">{call.message || (radio ? `Appel vocal · ${radio.text}` : "")}</p>
              <p className="mt-0.5 truncate font-mono text-[0.68rem] text-foreground-muted">
                Postal {encodePostal(call.x, call.y)} · {call.callerName} · il y a {sinceShort(call.createdAt, now)}
              </p>
            </div>
          );
        })}

        {closed.length > 0 && (
          <details className="px-3 py-2">
            <summary className="cursor-pointer font-mono text-[0.65rem] uppercase tracking-wider text-foreground-muted">
              Clôturés récemment ({closed.length})
            </summary>
            {closed.map((call) => (
              <p
                key={call.id}
                onClick={() => onSelect(call.id)}
                className="mt-1 cursor-pointer truncate font-mono text-[0.68rem] text-foreground-muted hover:text-foreground"
              >
                #{shortCallId(call)} · {NATURE[call.service]} · {call.message || "appel vocal tRadio"}
              </p>
            ))}
          </details>
        )}
      </div>

      {selected && (
        <CallDetail
          key={selected.id}
          call={selected}
          units={units}
          livePlayers={livePlayers}
          canFull={canFull}
          onRelay={(unitId) => onRelay(selected.id, unitId)}
          onClose={() => onClose(selected.id)}
          onLocate={() => onLocate(selected)}
        />
      )}
    </Panel>
  );
}
