"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Radio, Volume2, VolumeX } from "lucide-react";
import type { LeoRosterMember } from "@/lib/discord";
import type { Assignment } from "@/lib/dispatchAssignments";
import type { Call911 } from "@/lib/dispatchCalls";
import type { ApiLivePlayer, LivePlayer } from "@/lib/livePlayer";
import { PATROL_STATUSES, PATROL_STATUS_META, type PatrolStatus, type PatrolUnit } from "@/lib/patrolUnits";
import { encodePostal, isValidPostalFormat } from "@/lib/postalGrid";
import DispatcherMap from "../dispatcher/DispatcherMap";
import PostalSearch from "../dispatcher/PostalSearch";
import MdtShell from "./MdtShell";
import Panel from "./MdtPanel";
import MdtUnitsPanel, { type NewUnit } from "./MdtUnitsPanel";
import MdtCallsPanel from "./MdtCallsPanel";
import {
  abbreviateCallsign,
  clock,
  nearestAvailableUnit,
  normalizeCallsign,
  playAlertTone,
  shortCallId,
  STATUS_ALIASES,
  STATUS_SHORT,
  type JournalEntry,
  type JournalLevel,
  type MdtOperator,
} from "./mdtUtils";

// Rythmes de sondage repris de l'ancienne console /dispatcher (incident Upstash du 2026-10-30 :
// le quota gratuit a été épuisé par un sondage trop fréquent). Inutile de sonder plus vite que
// clk-dispatch ne pousse les positions.
const STALE_AFTER_MS = 9000;
const FEED_DOWN_AFTER_MS = 12000;
const POSITIONS_POLL_MS = 3000;
const DATA_POLL_MS = 6000;
const FAILURE_SLOWDOWN_THRESHOLD = 5;
const SLOW_POLL_MS = 5000;
const MUTE_KEY = "clk-mdt-muted";

const NATURE: Record<Call911["service"], string> = { police: "POLICE", ambulance: "MÉDICAL" };

/** Panneau dispatch de tRadio (serverAddress de tRadio/config/config.lua) : on y décroche les appels vocaux. */
const TRADIO_PANEL_URL = "http://217.145.72.102:25056/";

/** Ce que le journal compare d'un état à l'autre : statut CAD et, pour tRadio, état de l'appel vocal. */
const callState = (c: Call911) => ({ status: c.status, radio: c.radio?.status });
const LEVEL_COLOR: Record<JournalLevel, string> = { info: "text-foreground", alert: "text-[#ff4d5e]", ok: "text-[#3fcf8e]", error: "text-[#ff6b78]" };

const HELP = [
  "ST <indicatif> <statut>      statut : DISPO, C4, C6, C7, HS (indicatif complet ou abrégé : 7A12)",
  "AS <indicatif> <postal>      affecter une unité à un postal",
  "LB <indicatif>               libérer l'affectation",
  "AF <n° appel> [indicatif]    affecter l'appel (sans indicatif : unité dispo la plus proche)",
  "DF <n° appel>                diffuser l'appel à tout le service",
  "CL <n° appel>                clôturer l'appel",
  "NT <indicatif> <texte>       note de l'unité",
  "P <postal>                   unités les plus proches d'un postal",
];

async function postJson(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || `Erreur ${res.status}`);
  return data;
}

export default function MdtTerminal({
  operator,
  initialUnits,
  initialAssignments,
  initialCalls,
  leoRoster,
}: {
  operator: MdtOperator;
  initialUnits: PatrolUnit[];
  initialAssignments: Assignment[];
  initialCalls: Call911[];
  leoRoster: LeoRosterMember[];
}) {
  const router = useRouter();
  const canFull = operator.access === "full";

  const [units, setUnits] = useState(initialUnits);
  const [assignments, setAssignments] = useState(initialAssignments);
  const [calls, setCalls] = useState(initialCalls);
  const [livePlayers, setLivePlayers] = useState<LivePlayer[]>([]);
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);
  const [degraded, setDegraded] = useState(false);
  const [now, setNow] = useState(0);
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [selectedCallId, setSelectedCallId] = useState<string | null>(null);
  const [prefill, setPrefill] = useState<{ postal: string; nonce: number } | null>(null);
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [muted, setMuted] = useState(false);
  const [command, setCommand] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [showHelp, setShowHelp] = useState(false);

  const savingUnitIds = useRef(new Set<string>());
  const lastSeenRef = useRef(new Map<string, LivePlayer>());
  const snapshotRef = useRef({
    units: new Map(initialUnits.map((u) => [u.id, u])),
    calls: new Map(initialCalls.map((c) => [c.id, callState(c)])),
  });
  const journalIdRef = useRef(0);
  const mutedRef = useRef(false);
  const historyRef = useRef<{ list: string[]; index: number }>({ list: [], index: -1 });
  const commandInputRef = useRef<HTMLInputElement>(null);

  const ownUnitIds = new Set(units.filter((u) => u.members.includes(operator.discordId)).map((u) => u.id));

  const log = useCallback((items: Array<{ text: string; level: JournalLevel }>) => {
    if (!items.length) return;
    const at = Date.now();
    setJournal((list) => [...items.map((i) => ({ ...i, at, id: ++journalIdRef.current })), ...list].slice(0, 200));
  }, []);

  // Horloge + préférence de son (lue après le montage : localStorage n'existe pas côté serveur).
  useEffect(() => {
    const start = setTimeout(() => {
      setNow(Date.now());
      try {
        const stored = localStorage.getItem(MUTE_KEY) === "1";
        mutedRef.current = stored;
        setMuted(stored);
      } catch {
        // stockage bloqué (navigation privée) : son activé par défaut
      }
      log([{ text: `Session ouverte · ${operator.matricule} · ${operator.displayName}`, level: "ok" }]);
    }, 0);
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearTimeout(start);
      clearInterval(t);
    };
  }, [log, operator.matricule, operator.displayName]);

  // F2 : retour à la ligne de commande, où qu'on soit dans le terminal.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "F2") {
        e.preventDefault();
        commandInputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    mutedRef.current = next;
    try {
      localStorage.setItem(MUTE_KEY, next ? "1" : "0");
    } catch {
      // préférence non mémorisée, sans conséquence
    }
  }

  /** Journal automatique : compare chaque nouvel état reçu au précédent. */
  const diffAndLog = useCallback(
    (nextUnits: PatrolUnit[], nextCalls: Call911[]) => {
      const prev = snapshotRef.current;
      const entries: Array<{ text: string; level: JournalLevel }> = [];
      let newCall = false;

      for (const u of nextUnits) {
        const before = prev.units.get(u.id);
        if (!before) entries.push({ text: `${u.callsign} (${u.department}) en service`, level: "ok" });
        else if (before.status !== u.status)
          entries.push({ text: `${u.callsign} → ${STATUS_SHORT[u.status]} · ${PATROL_STATUS_META[u.status].label}`, level: "info" });
      }
      for (const [id, u] of prev.units) if (!nextUnits.some((n) => n.id === id)) entries.push({ text: `${u.callsign} retirée du service`, level: "info" });

      for (const c of nextCalls) {
        const before = prev.calls.get(c.id);
        const ref = `#${shortCallId(c)}`;
        const radio = c.source === "tradio" ? c.radio?.status : undefined;
        if (!before && c.status === "pending") {
          newCall = true;
          entries.push({
            text: `NOUVEL APPEL ${ref} · ${NATURE[c.service]}${radio ? " · VOCAL tRadio" : ""} · Postal ${encodePostal(c.x, c.y)}`,
            level: "alert",
          });
        }
        if (before && radio && before.radio !== radio) {
          if (radio === "accepted") entries.push({ text: `Appel ${ref} décroché sur tRadio par ${c.radio?.acceptedBy ?? "le dispatch"}`, level: "ok" });
          else if (radio === "ended") entries.push({ text: `Appel ${ref} : fin de l'appel vocal`, level: "info" });
        }
        if (before && before.status !== c.status) {
          if (c.status === "relayed") {
            const unit = nextUnits.find((u) => u.id === c.relayedToUnitId);
            entries.push({ text: `Appel ${ref} ${unit ? `affecté à ${unit.callsign}` : "diffusé au service"} par ${c.relayedBy}`, level: "info" });
          } else if (c.status === "closed") entries.push({ text: `Appel ${ref} clôturé par ${c.closedBy ?? "?"}`, level: "info" });
        }
      }

      snapshotRef.current = { units: new Map(nextUnits.map((u) => [u.id, u])), calls: new Map(nextCalls.map((c) => [c.id, callState(c)])) };
      log(entries);
      if (newCall && !mutedRef.current) playAlertTone();
    },
    [log]
  );

  // Flux AVL (positions)
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    let controller: AbortController | null = null;
    let failures = 0;

    async function poll() {
      controller?.abort();
      controller = new AbortController();
      try {
        const res = await fetch("/api/dispatcher/positions", { signal: controller.signal });
        if (!res.ok) throw new Error("positions");
        const data: { generatedAt: string | null; players: ApiLivePlayer[] } = await res.json();
        failures = 0;
        if (cancelled) return;
        setDegraded(false);
        setGeneratedAt(data.generatedAt);

        const t = Date.now();
        const next = new Map(lastSeenRef.current);
        const seen = new Set<string>();
        for (const p of data.players) {
          next.set(p.discordId, { ...p, lastSeenAt: t, stale: false });
          seen.add(p.discordId);
        }
        for (const [id, v] of next) {
          if (seen.has(id)) continue;
          if (t - v.lastSeenAt > STALE_AFTER_MS) next.delete(id);
          else next.set(id, { ...v, stale: true });
        }
        lastSeenRef.current = next;
        setLivePlayers(Array.from(next.values()));
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        failures += 1;
        if (failures >= FAILURE_SLOWDOWN_THRESHOLD && !cancelled) setDegraded(true);
      } finally {
        if (!cancelled) timer = setTimeout(poll, failures >= FAILURE_SLOWDOWN_THRESHOLD ? SLOW_POLL_MS : POSITIONS_POLL_MS);
      }
    }

    poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller?.abort();
    };
  }, []);

  // Unités, affectations, appels
  useEffect(() => {
    const t = setInterval(async () => {
      try {
        const [unitsRes, assignRes, callsRes] = await Promise.all([
          fetch("/api/patrol-units"),
          fetch("/api/dispatcher/assign"),
          fetch("/api/dispatcher/calls"),
        ]);
        if (unitsRes.status === 401 || callsRes.status === 401) {
          router.refresh(); // session du terminal expirée : retour à l'écran de connexion
          return;
        }
        const nextUnits: PatrolUnit[] | null = unitsRes.ok ? (await unitsRes.json()).units : null;
        const nextCalls: Call911[] | null = callsRes.ok ? (await callsRes.json()).calls : null;
        if (assignRes.ok) setAssignments((await assignRes.json()).assignments);
        if (nextUnits) {
          setUnits((current) => nextUnits.map((u) => (savingUnitIds.current.has(u.id) ? current.find((c) => c.id === u.id) || u : u)));
        }
        if (nextCalls) setCalls(nextCalls);
        if (nextUnits && nextCalls) diffAndLog(nextUnits, nextCalls);
      } catch {
        // réseau ponctuellement indisponible : on retente au prochain cycle
      }
    }, DATA_POLL_MS);
    return () => clearInterval(t);
  }, [diffAndLog, router]);

  // ---------- Actions ----------
  async function saveUnit(id: string, patch: Partial<PatrolUnit>) {
    const current = units.find((u) => u.id === id);
    if (!current) return;
    setUnits((list) => list.map((u) => (u.id === id ? { ...u, ...patch } : u)));
    savingUnitIds.current.add(id);
    try {
      await postJson("/api/patrol-units", "POST", canFull ? { ...current, ...patch } : { id, ...patch });
    } catch (err) {
      setUnits((list) => list.map((u) => (u.id === id ? current : u))); // refusé : on revient à l'état réel
      throw err;
    } finally {
      savingUnitIds.current.delete(id);
    }
  }

  /** Affiche l'erreur d'une action lancée depuis l'interface (les commandes gèrent la leur). */
  function report(action: Promise<unknown>) {
    action.catch((err) => setFeedback({ ok: false, text: (err as Error).message }));
  }

  async function addUnit(newUnit: NewUnit) {
    try {
      const data = await postJson("/api/patrol-units", "POST", { ...newUnit, status: "service" });
      setUnits((list) => [...list, data.unit as PatrolUnit]);
      setFeedback({ ok: true, text: `${newUnit.callsign} mise en service.` });
    } catch (err) {
      setFeedback({ ok: false, text: (err as Error).message });
    }
  }

  async function removeUnit(id: string) {
    await postJson(`/api/patrol-units?id=${encodeURIComponent(id)}`, "DELETE");
    setUnits((list) => list.filter((u) => u.id !== id));
    setSelectedUnitId(null);
  }

  async function assignUnit(unitId: string, postal: string) {
    const data = await postJson("/api/dispatcher/assign", "POST", { unitId, postal });
    setAssignments((list) => [...list.filter((a) => a.unitId !== unitId), data.assignment as Assignment]);
  }

  async function clearAssignment(unitId: string) {
    await postJson(`/api/dispatcher/assign?unitId=${encodeURIComponent(unitId)}`, "DELETE");
    setAssignments((list) => list.filter((a) => a.unitId !== unitId));
  }

  async function patchCall(id: string, body: Record<string, unknown>) {
    const data = await postJson("/api/dispatcher/calls", "PATCH", { id, ...body });
    setCalls((list) => list.map((c) => (c.id === id ? (data.call as Call911) : c)));
  }

  async function logout() {
    await fetch("/api/mdt/logout", { method: "POST" });
    router.refresh();
  }

  // ---------- Ligne de commande ----------
  function findUnit(token: string): PatrolUnit | null {
    const wanted = normalizeCallsign(token);
    if (!wanted) return null;
    const exact = units.find((u) => normalizeCallsign(u.callsign) === wanted || abbreviateCallsign(u.callsign) === wanted);
    if (exact) return exact;
    const partial = units.filter((u) => normalizeCallsign(u.callsign).startsWith(wanted));
    return partial.length === 1 ? partial[0] : null;
  }

  function findCall(token: string): Call911 | null {
    const wanted = token.replace(/^#/, "").toUpperCase();
    return calls.find((c) => shortCallId(c) === wanted) ?? null;
  }

  async function runCommand(raw: string): Promise<{ ok: boolean; text: string }> {
    const [verb = "", ...args] = raw.trim().split(/\s+/);
    const op = verb.toUpperCase();
    const fullOnly = () => ({ ok: false, text: "Commande réservée au dispatch." });

    if (op === "AIDE" || op === "?" || op === "HELP") {
      setShowHelp((s) => !s);
      return { ok: true, text: "Liste des commandes affichée." };
    }
    if (op === "ST") {
      const unit = findUnit(args[0] ?? "");
      const status = STATUS_ALIASES[(args[1] ?? "").toUpperCase()];
      if (!unit) return { ok: false, text: `Unité inconnue : ${args[0] ?? "?"}` };
      if (!status) return { ok: false, text: "Statut attendu : DISPO, C4, C6, C7, HS" };
      if (!canFull && !ownUnitIds.has(unit.id)) return { ok: false, text: "Tu ne peux changer que le statut de ton unité." };
      await saveUnit(unit.id, { status });
      return { ok: true, text: `${unit.callsign} → ${PATROL_STATUS_META[status].label}` };
    }
    if (op === "NT") {
      const unit = findUnit(args[0] ?? "");
      if (!unit) return { ok: false, text: `Unité inconnue : ${args[0] ?? "?"}` };
      if (!canFull && !ownUnitIds.has(unit.id)) return { ok: false, text: "Tu ne peux annoter que ton unité." };
      await saveUnit(unit.id, { note: args.slice(1).join(" ") });
      return { ok: true, text: `Note de ${unit.callsign} enregistrée.` };
    }
    if (op === "P") {
      const postal = (args[0] ?? "").toUpperCase();
      if (!isValidPostalFormat(postal)) return { ok: false, text: "Postal invalide (ex. 7D12)." };
      if (!canFull) return fullOnly();
      setPrefill({ postal, nonce: Date.now() });
      return { ok: true, text: `Unités proches de ${postal} affichées.` };
    }

    if (!["AS", "LB", "AF", "DF", "CL"].includes(op)) return { ok: false, text: `Commande inconnue : ${verb}. Tape AIDE.` };
    if (!canFull) return fullOnly();

    if (op === "AS") {
      const unit = findUnit(args[0] ?? "");
      const postal = (args[1] ?? "").toUpperCase();
      if (!unit) return { ok: false, text: `Unité inconnue : ${args[0] ?? "?"}` };
      if (!isValidPostalFormat(postal)) return { ok: false, text: "Postal invalide (ex. 7D12)." };
      await assignUnit(unit.id, postal);
      return { ok: true, text: `${unit.callsign} affectée au postal ${postal}.` };
    }
    if (op === "LB") {
      const unit = findUnit(args[0] ?? "");
      if (!unit) return { ok: false, text: `Unité inconnue : ${args[0] ?? "?"}` };
      await clearAssignment(unit.id);
      return { ok: true, text: `${unit.callsign} libérée.` };
    }

    const call = findCall(args[0] ?? "");
    if (!call) return { ok: false, text: `Appel inconnu : ${args[0] ?? "?"}` };
    if (op === "CL") {
      await patchCall(call.id, { action: "close" });
      return { ok: true, text: `Appel #${shortCallId(call)} clôturé.` };
    }
    if (op === "DF") {
      await patchCall(call.id, { action: "relay", unitId: null });
      return { ok: true, text: `Appel #${shortCallId(call)} diffusé au service.` };
    }
    // AF
    const unit = args[1]
      ? findUnit(args[1])
      : nearestAvailableUnit(call, units, livePlayers, (u) => PATROL_STATUS_META[u.status].available)?.unit ?? null;
    if (!unit) return { ok: false, text: args[1] ? `Unité inconnue : ${args[1]}` : "Aucune unité disponible localisée." };
    await patchCall(call.id, { action: "relay", unitId: unit.id });
    return { ok: true, text: `Appel #${shortCallId(call)} affecté à ${unit.callsign}.` };
  }

  async function submitCommand(e: React.FormEvent) {
    e.preventDefault();
    const raw = command.trim();
    if (!raw) return;
    historyRef.current = { list: [raw, ...historyRef.current.list].slice(0, 30), index: -1 };
    setCommand("");
    try {
      setFeedback(await runCommand(raw));
    } catch (err) {
      setFeedback({ ok: false, text: (err as Error).message });
    }
  }

  function onCommandKey(e: React.KeyboardEvent<HTMLInputElement>) {
    const h = historyRef.current;
    if (e.key === "ArrowUp" && h.list.length) {
      e.preventDefault();
      h.index = Math.min(h.index + 1, h.list.length - 1);
      setCommand(h.list[h.index]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      h.index = Math.max(h.index - 1, -1);
      setCommand(h.index >= 0 ? h.list[h.index] : "");
    }
  }

  // ---------- Affichage ----------
  const feedAge = generatedAt && now ? now - new Date(generatedAt).getTime() : null;
  const feedDown = generatedAt === null || (feedAge !== null && feedAge > FEED_DOWN_AFTER_MS);
  const pendingCalls = calls.filter((c) => c.status === "pending").length;
  const ownUnits = units.filter((u) => ownUnitIds.has(u.id));

  return (
    <MdtShell>
      {/* Bandeau */}
      <header className="flex h-12 shrink-0 items-center gap-4 border-b border-border bg-background px-3 sm:px-4">
        <div className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" className="h-8 w-8" />
          <div className="leading-tight">
            <p className="font-display text-sm font-semibold uppercase tracking-wider">CLK · CAD</p>
            <p className="hidden font-mono text-[0.6rem] uppercase tracking-widest text-foreground-muted sm:block">
              LA Regional Communications · {canFull ? "Poste dispatch" : "Terminal unité"}
            </p>
          </div>
        </div>

        <div className="hidden flex-1 items-center justify-center gap-1.5 font-mono text-[0.68rem] lg:flex">
          {PATROL_STATUSES.map((s) => {
            const meta = PATROL_STATUS_META[s];
            return (
              <span key={s} title={meta.label} className="flex items-center gap-1.5 rounded border border-border px-2 py-1">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: meta.color }} />
                <span className="font-semibold">{units.filter((u) => u.status === s).length}</span>
                <span className="text-foreground-muted">{STATUS_SHORT[s]}</span>
              </span>
            );
          })}
          <span
            className={`ml-2 rounded border px-2 py-1 font-semibold ${
              pendingCalls ? "animate-pulse border-[#ff4d5e] bg-[#ff4d5e]/15 text-[#ff4d5e]" : "border-border text-foreground-muted"
            }`}
          >
            {pendingCalls} APPEL{pendingCalls > 1 ? "S" : ""} EN ATTENTE
          </span>
        </div>

        <div className="ml-auto flex items-center gap-3 font-mono text-xs">
          <span
            title={feedDown ? "Positions des unités indisponibles" : "Positions des unités à jour"}
            className={`hidden items-center gap-1.5 sm:flex ${feedDown || degraded ? "text-[#ff6b78]" : "text-[#3fcf8e]"}`}
          >
            <span className={`h-2 w-2 rounded-full ${feedDown || degraded ? "bg-[#ff6b78]" : "animate-pulse bg-[#3fcf8e]"}`} />
            AVL
          </span>
          <span className="text-right leading-tight">
            <span className="block text-sm font-semibold tabular-nums">{now ? clock(now) : "--:--:--"}</span>
            <span className="hidden text-[0.6rem] uppercase text-foreground-muted sm:block">
              {now ? new Date(now).toLocaleDateString("fr-FR", { weekday: "short", day: "2-digit", month: "2-digit" }) : ""}
            </span>
          </span>
          <span className="hidden border-l border-border pl-3 text-right leading-tight md:block">
            <span className="block font-semibold text-clk-gold">{operator.matricule}</span>
            <span className="block max-w-[14rem] truncate text-[0.62rem] text-foreground-muted">
              {operator.displayName}
              {operator.rank ? ` · ${operator.rank}` : ""}
            </span>
          </span>
          {canFull && (
            <a
              href={TRADIO_PANEL_URL}
              target="_blank"
              rel="noreferrer"
              title="Ouvrir le panneau dispatch tRadio (décrocher les appels vocaux)"
              className="flex items-center gap-1.5 rounded border border-border px-2 py-1 text-[0.68rem] uppercase text-foreground-muted hover:border-clk-gold/60 hover:text-clk-gold"
            >
              <Radio className="h-3.5 w-3.5" /> <span className="hidden sm:inline">tRadio</span>
            </a>
          )}
          <button
            type="button"
            onClick={toggleMute}
            title={muted ? "Activer l'alerte sonore des appels" : "Couper l'alerte sonore des appels"}
            className="rounded p-1.5 text-foreground-muted hover:bg-white/5 hover:text-foreground"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={logout}
            title="Fin de service (déconnexion du terminal)"
            className="flex items-center gap-1.5 rounded border border-border px-2 py-1 text-[0.68rem] uppercase text-foreground-muted hover:border-[#ff6b78]/60 hover:text-[#ff6b78]"
          >
            <LogOut className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Fin de service</span>
          </button>
        </div>
      </header>

      {!canFull && (
        <div className="shrink-0 border-b border-border bg-clk-gold/10 px-4 py-1.5 font-mono text-[0.7rem] text-clk-gold">
          MODE UNITÉ ·{" "}
          {ownUnits.length
            ? `${ownUnits.map((u) => u.callsign).join(", ")} : change ton statut dans le tableau ou avec ST ${ownUnits[0].callsign} C6`
            : "aucune unité ne t'est attribuée, demande au dispatch de t'ajouter à un équipage"}
        </div>
      )}
      {(degraded || feedDown) && (
        <div className="shrink-0 border-b border-[#ff6b78]/40 bg-[#ff6b78]/10 px-4 py-1 font-mono text-[0.7rem] text-[#ff6b78]">
          {degraded
            ? "LIAISON AVL INSTABLE · nouvelle tentative en cours"
            : generatedAt === null
              ? "AUCUNE POSITION REÇUE · vérifier que la ressource clk-dispatch tourne sur le serveur de jeu"
              : "LIAISON AVL INTERROMPUE · dernières positions connues affichées"}
        </div>
      )}

      {/* Écran principal */}
      <main className="grid min-h-0 flex-1 grid-cols-1 gap-px overflow-y-auto bg-border lg:grid-cols-12 lg:overflow-hidden">
        <div className="flex min-h-[60vh] flex-col lg:col-span-4 lg:min-h-0">
          <MdtUnitsPanel
            units={units}
            livePlayers={livePlayers}
            assignments={assignments}
            calls={calls}
            roster={leoRoster}
            now={now}
            selectedId={selectedUnitId}
            onSelect={setSelectedUnitId}
            canFull={canFull}
            ownUnitIds={ownUnitIds}
            onStatus={(id, status: PatrolStatus) => report(saveUnit(id, { status }))}
            onNote={(id, note) => report(saveUnit(id, { note }))}
            onMembers={(id, members) => report(saveUnit(id, { members }))}
            onClearAssignment={(id) => report(clearAssignment(id))}
            onRemove={(id) => report(removeUnit(id))}
            onAdd={addUnit}
          />
        </div>

        <div className="flex min-h-[60vh] flex-col gap-px lg:col-span-4 lg:min-h-0">
          <MdtCallsPanel
            calls={calls}
            units={units}
            livePlayers={livePlayers}
            now={now}
            selectedId={selectedCallId}
            onSelect={setSelectedCallId}
            canFull={canFull}
            onRelay={(callId, unitId) => report(patchCall(callId, { action: "relay", unitId }))}
            onClose={(callId) => report(patchCall(callId, { action: "close" }))}
            onLocate={(call) => setPrefill({ postal: encodePostal(call.x, call.y), nonce: Date.now() })}
          />
          <Panel title="Journal" className="h-52 shrink-0">
            <div className="min-h-0 flex-1 overflow-y-auto px-3 py-1.5 font-mono text-[0.7rem] leading-relaxed">
              {journal.map((entry) => (
                <p key={entry.id} className={LEVEL_COLOR[entry.level]}>
                  <span className="text-foreground-muted">[{clock(entry.at)}]</span> {entry.text}
                </p>
              ))}
            </div>
          </Panel>
        </div>

        <div className="flex min-h-[60vh] flex-col gap-px lg:col-span-4 lg:min-h-0">
          <Panel title="Carte AVL" right={<span className="text-foreground-muted">{livePlayers.length} suivi{livePlayers.length > 1 ? "s" : ""}</span>}>
            <div className="p-2">
              <DispatcherMap
                units={units}
                livePlayers={livePlayers}
                selectedId={selectedUnitId}
                onSelect={(id) => setSelectedUnitId(units.some((u) => u.id === id) ? id : null)}
                feedDown={feedDown}
                heightClass="h-[58vh]"
              />
            </div>
          </Panel>
          {canFull && (
            <div className="min-h-0 flex-1 overflow-y-auto bg-background-elevated p-2">
              <PostalSearch
                key={prefill?.nonce ?? "default"}
                units={units}
                livePlayers={livePlayers}
                onAssign={(unitId, postal) => report(assignUnit(unitId, postal))}
                initialPostal={prefill?.postal}
              />
            </div>
          )}
        </div>
      </main>

      {/* Ligne de commande */}
      <footer className="relative shrink-0 border-t border-border bg-background font-mono text-xs">
        {showHelp && (
          <div className="absolute bottom-full left-0 right-0 border-t border-border bg-background/95 px-4 py-2 text-[0.7rem] leading-relaxed text-foreground-muted backdrop-blur">
            {HELP.map((line) => (
              <p key={line} className="whitespace-pre">
                {line}
              </p>
            ))}
            <p className="mt-1">↑/↓ : historique · F2 : revenir ici · AIDE : masquer</p>
          </div>
        )}
        <form onSubmit={submitCommand} className="flex h-11 items-center gap-2 px-3 sm:px-4">
          <span className="font-semibold text-clk-gold">{operator.matricule}&gt;</span>
          <input
            ref={commandInputRef}
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            onKeyDown={onCommandKey}
            placeholder="Commande (AIDE pour la liste)"
            spellCheck={false}
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent uppercase outline-none placeholder:normal-case placeholder:text-foreground-muted/60"
          />
          {feedback && (
            <span className={`hidden max-w-[50%] truncate sm:inline ${feedback.ok ? "text-[#3fcf8e]" : "text-[#ff6b78]"}`}>
              {feedback.ok ? "OK" : "ERREUR"} · {feedback.text}
            </span>
          )}
        </form>
      </footer>
    </MdtShell>
  );
}
