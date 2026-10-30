"use client";

import { useEffect, useRef, useState } from "react";
import type { LeoRosterMember } from "@/lib/discord";
import type { PatrolUnit, PatrolStatus } from "@/lib/patrolUnits";
import type { Assignment } from "@/lib/dispatchAssignments";
import type { Call911 } from "@/lib/dispatchCalls";
import { encodePostal } from "@/lib/postalGrid";
import DispatcherMap from "./DispatcherMap";
import UnitCardList from "./UnitCardList";
import PostalSearch from "./PostalSearch";
import CallsPanel from "./CallsPanel";

export type LivePlayer = {
  discordId: string;
  job: string;
  grade?: string;
  x: number;
  y: number;
  z: number;
  heading: number;
  inVehicle: boolean;
  vehiclePlate: string | null;
  vehicleModel: number | string | null;
  unitId: string | null;
  callsign: string | null;
  department: string | null;
  postal: string | null;
  lastSeenAt: number;
  stale: boolean;
};

type ApiPlayer = Omit<LivePlayer, "lastSeenAt" | "stale">;

// Incident du 2026-10-30 : le quota gratuit Upstash (500 000 requêtes/mois, partagé par tout
// le site) a été épuisé par un sondage trop fréquent côté serveur de jeu + navigateur. Les
// intervalles ci-dessous sont volontairement plus prudents qu'au départ — gardés alignés sur
// Config.PushIntervalMs/PollCallsIntervalMs de clk-dispatch (inutile de sonder plus vite que la
// source ne se met à jour).
const STALE_AFTER_MS = 9000;
const FEED_DOWN_AFTER_MS = 12000;
const POSITIONS_POLL_MS = 3000;
const UNITS_POLL_MS = 6000;
const FAILURE_SLOWDOWN_THRESHOLD = 5;
const SLOW_POLL_MS = 5000;

async function patchUnit(id: string, patch: { status?: PatrolStatus; note?: string }) {
  await fetch("/api/patrol-units", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, ...patch }),
  });
}

export default function DispatcherConsole({
  initialUnits,
  initialAssignments,
  initialCalls,
  leoRoster,
}: {
  initialUnits: PatrolUnit[];
  initialAssignments: Assignment[];
  initialCalls: Call911[];
  leoRoster: LeoRosterMember[];
}) {
  const [units, setUnits] = useState(initialUnits);
  const [assignments, setAssignments] = useState(initialAssignments);
  const [calls, setCalls] = useState(initialCalls);
  const [livePlayers, setLivePlayers] = useState<LivePlayer[]>([]);
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [degraded, setDegraded] = useState(false);
  const [nowTick, setNowTick] = useState(0);
  const [prefill, setPrefill] = useState<{ postal: string; nonce: number } | null>(null);

  const savingUnitIds = useRef(new Set<string>());
  const lastSeenRef = useRef(new Map<string, LivePlayer>());

  // Horloge locale (état React) pour calculer la fraîcheur du flux sans appeler Date.now()
  // directement pendant le rendu.
  useEffect(() => {
    const t = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    let abortController: AbortController | null = null;
    let failures = 0;

    async function poll() {
      abortController?.abort();
      const controller = new AbortController();
      abortController = controller;

      try {
        const res = await fetch("/api/dispatcher/positions", { signal: controller.signal });
        if (!res.ok) throw new Error("positions fetch failed");
        const data: { generatedAt: string | null; players: ApiPlayer[] } = await res.json();

        failures = 0;
        if (cancelled) return;
        setDegraded(false);
        setGeneratedAt(data.generatedAt);

        const now = Date.now();
        const next = new Map(lastSeenRef.current);
        const seen = new Set<string>();
        for (const p of data.players) {
          next.set(p.discordId, { ...p, lastSeenAt: now, stale: false });
          seen.add(p.discordId);
        }
        for (const [id, v] of next) {
          if (seen.has(id)) continue;
          const age = now - v.lastSeenAt;
          if (age > STALE_AFTER_MS) next.delete(id);
          else next.set(id, { ...v, stale: true });
        }
        lastSeenRef.current = next;
        setLivePlayers(Array.from(next.values()));
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        failures += 1;
        if (failures >= FAILURE_SLOWDOWN_THRESHOLD && !cancelled) setDegraded(true);
      } finally {
        if (!cancelled) {
          const delay = failures >= FAILURE_SLOWDOWN_THRESHOLD ? SLOW_POLL_MS : POSITIONS_POLL_MS;
          timer = setTimeout(poll, delay);
        }
      }
    }

    poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
      abortController?.abort();
    };
  }, []);

  useEffect(() => {
    const t = setInterval(async () => {
      try {
        const [unitsRes, assignRes, callsRes] = await Promise.all([
          fetch("/api/patrol-units"),
          fetch("/api/dispatcher/assign"),
          fetch("/api/dispatcher/calls"),
        ]);
        if (unitsRes.ok) {
          const data = await unitsRes.json();
          setUnits((current) => {
            const incoming = data.units as PatrolUnit[];
            return incoming.map((u) => (savingUnitIds.current.has(u.id) ? current.find((c) => c.id === u.id) || u : u));
          });
        }
        if (assignRes.ok) {
          const data = await assignRes.json();
          setAssignments(data.assignments as Assignment[]);
        }
        if (callsRes.ok) {
          const data = await callsRes.json();
          setCalls(data.calls as Call911[]);
        }
      } catch {
        // réseau ponctuellement indisponible : on retente au prochain cycle
      }
    }, UNITS_POLL_MS);
    return () => clearInterval(t);
  }, []);

  async function updateUnitStatus(id: string, status: PatrolStatus) {
    setUnits((list) => list.map((u) => (u.id === id ? { ...u, status } : u)));
    savingUnitIds.current.add(id);
    try {
      await patchUnit(id, { status });
    } finally {
      savingUnitIds.current.delete(id);
    }
  }

  async function updateUnitNote(id: string, note: string) {
    setUnits((list) => list.map((u) => (u.id === id ? { ...u, note } : u)));
    savingUnitIds.current.add(id);
    try {
      await patchUnit(id, { note });
    } finally {
      savingUnitIds.current.delete(id);
    }
  }

  async function assignUnit(unitId: string, postal: string) {
    const res = await fetch("/api/dispatcher/assign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ unitId, postal }),
    });
    if (!res.ok) return;
    const data = await res.json();
    setAssignments((list) => [...list.filter((a) => a.unitId !== unitId), data.assignment as Assignment]);
  }

  async function clearUnitAssignment(unitId: string) {
    setAssignments((list) => list.filter((a) => a.unitId !== unitId));
    await fetch(`/api/dispatcher/assign?unitId=${encodeURIComponent(unitId)}`, { method: "DELETE" });
  }

  async function patchCall(id: string, body: Record<string, unknown>) {
    const res = await fetch("/api/dispatcher/calls", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...body }),
    });
    if (!res.ok) return;
    const data = await res.json();
    setCalls((list) => list.map((c) => (c.id === id ? (data.call as Call911) : c)));
  }

  function relayCallTo(callId: string, unitId: string | null) {
    patchCall(callId, { action: "relay", unitId });
  }

  function closeCallById(callId: string) {
    patchCall(callId, { action: "close" });
  }

  function chooseUnitForCall(call: Call911) {
    setPrefill({ postal: encodePostal(call.x, call.y), nonce: Date.now() });
  }

  const feedAgeMs = generatedAt && nowTick ? nowTick - new Date(generatedAt).getTime() : null;
  const feedDown = generatedAt === null || (feedAgeMs !== null && feedAgeMs > FEED_DOWN_AFTER_MS);

  return (
    <div>
      {(degraded || feedDown) && (
        <div className="mb-4 rounded-xl border border-clk-danger/40 bg-clk-danger/10 px-4 py-2.5 text-sm text-clk-danger">
          {degraded
            ? "Connexion au flux de positions instable — nouvelle tentative en cours."
            : generatedAt === null
              ? "Aucune donnée de position reçue — vérifie que la ressource clk-dispatch tourne sur le serveur de jeu."
              : "Flux de positions interrompu — dernières positions connues affichées."}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <DispatcherMap
            units={units}
            livePlayers={livePlayers}
            selectedId={selectedId}
            onSelect={setSelectedId}
            feedDown={feedDown}
          />
        </div>

        <div className="flex max-h-[85vh] flex-col gap-4 overflow-y-auto lg:col-span-1">
          <CallsPanel
            calls={calls}
            units={units}
            livePlayers={livePlayers}
            onRelay={relayCallTo}
            onClose={closeCallById}
            onChooseUnit={chooseUnitForCall}
          />

          <UnitCardList
            units={units}
            livePlayers={livePlayers}
            assignments={assignments}
            leoRoster={leoRoster}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onStatusChange={updateUnitStatus}
            onNoteChange={updateUnitNote}
            onClearAssignment={clearUnitAssignment}
          />

          <PostalSearch
            key={prefill?.nonce ?? "default"}
            units={units}
            livePlayers={livePlayers}
            onAssign={assignUnit}
            initialPostal={prefill?.postal}
          />
        </div>
      </div>
    </div>
  );
}
