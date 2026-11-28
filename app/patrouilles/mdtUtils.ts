import type { Call911 } from "@/lib/dispatchCalls";
import type { PatrolStatus, PatrolUnit } from "@/lib/patrolUnits";
import type { LivePlayer } from "@/lib/livePlayer";
import { distance } from "@/lib/postalGrid";

export type JournalLevel = "info" | "alert" | "ok" | "error";
export type JournalEntry = { id: number; at: number; text: string; level: JournalLevel };

/** Opérateur connecté au terminal. */
export type MdtOperator = {
  discordId: string;
  matricule: string;
  displayName: string;
  rank: string | null;
  access: "full" | "unit";
};

/** Numéro court d'un appel, comme sur un CAD : 4 derniers caractères de son identifiant. */
export function shortCallId(call: Pick<Call911, "id">): string {
  return call.id.replace(/[^a-zA-Z0-9]/g, "").slice(-4).toUpperCase();
}

/** "7-Adam-9", "7 ADAM 9" -> "7ADAM9" : comparaison d'indicatifs tapés à la main. */
export function normalizeCallsign(text: string): string {
  return text.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** Abréviation radio : "7-ADAM-12" -> "7A12", "MEDIC-49" -> "M49" (chaque mot réduit à sa première lettre). */
export function abbreviateCallsign(callsign: string): string {
  return callsign
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter(Boolean)
    .map((part) => (/^\d+$/.test(part) ? part : part[0]))
    .join("");
}

/** Statuts acceptés dans la ligne de commande (codes radio courants + abréviations). */
export const STATUS_ALIASES: Record<string, PatrolStatus> = {
  DISPO: "service", SERVICE: "service", ES: "service", "108": "service", "10-8": "service",
  C4: "code4", CODE4: "code4", "4": "code4",
  C6: "code6", CODE6: "code6", "6": "code6",
  C7: "busy", CODE7: "busy", "7": "busy", PAUSE: "busy",
  HS: "offline", OFF: "offline", "107": "offline", "10-7": "offline",
};

/** Abréviation affichée dans les tableaux. */
export const STATUS_SHORT: Record<PatrolStatus, string> = {
  service: "DISPO",
  code4: "C4",
  code6: "C6",
  busy: "C7",
  offline: "HS",
};

export function clock(ms: number, withSeconds = true): string {
  return new Date(ms).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: withSeconds ? "2-digit" : undefined });
}

/** "4m", "2h", "3j" depuis un horodatage ISO. */
export function sinceShort(iso: string | undefined, now: number): string {
  if (!iso || !now) return "—";
  const min = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  return h < 24 ? `${h}h` : `${Math.floor(h / 24)}j`;
}

const RADIO_END_REASONS: Record<string, string> = {
  caller_ended: "raccroché par l'appelant",
  hangup: "raccroché par l'appelant",
  dispatcher_ended: "terminé par le dispatch",
  caller_no_answer: "l'appelant n'a pas répondu",
  caller_offline: "appelant déconnecté",
  queue_timeout: "sans réponse (5 min)",
};

/** État de l'appel vocal tRadio en clair, ou null pour un appel texte. */
export function radioCallLabel(call: Call911): { text: string; color: string } | null {
  const radio = call.radio;
  if (call.source !== "tradio" || !radio) return null;
  if (radio.status === "queued") {
    return { text: radio.noDispatcher ? "EN LIGNE · aucun dispatcher sur tRadio" : "EN LIGNE · à décrocher sur tRadio", color: "#ff4d5e" };
  }
  if (radio.status === "accepted") return { text: `DÉCROCHÉ par ${radio.acceptedBy ?? "le dispatch"}`, color: "#3fcf8e" };
  const reason = radio.endReason ? RADIO_END_REASONS[radio.endReason] ?? radio.endReason : "terminé";
  return { text: radio.acceptedBy ? `Fin d'appel · ${reason}` : `NON DÉCROCHÉ · ${reason}`, color: "#7d8aa3" };
}

/** Joueur en ligne de chaque unité (le premier membre suivi par le flux AVL). */
export function firstPlayerByUnit(livePlayers: LivePlayer[]): Map<string, LivePlayer> {
  const map = new Map<string, LivePlayer>();
  for (const p of livePlayers) if (p.unitId && !map.has(p.unitId)) map.set(p.unitId, p);
  return map;
}

/** Unité disponible la plus proche d'un appel (null si aucune n'est localisée). */
export function nearestAvailableUnit(
  call: Call911,
  units: PatrolUnit[],
  livePlayers: LivePlayer[],
  isAvailable: (u: PatrolUnit) => boolean
): { unit: PatrolUnit; meters: number } | null {
  const players = firstPlayerByUnit(livePlayers);
  let best: { unit: PatrolUnit; meters: number } | null = null;
  for (const unit of units) {
    const player = players.get(unit.id);
    if (!player || !isAvailable(unit)) continue;
    const meters = distance(call, player);
    if (!best || meters < best.meters) best = { unit, meters };
  }
  return best;
}

/** Tonalité d'alerte "nouvel appel" (deux bips), générée sans fichier audio. */
export function playAlertTone() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [0, 0.22].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.value = i === 0 ? 880 : 660;
      gain.gain.setValueAtTime(0.06, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + offset + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.2);
    });
    setTimeout(() => ctx.close(), 800);
  } catch {
    // navigateur sans Web Audio ou son bloqué tant que la page n'a pas reçu de clic : silencieux
  }
}
