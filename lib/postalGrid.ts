import { WORLD_BOUNDS } from "./worldBounds";

/**
 * Grille d'adressage interne CLK — PAS un vrai système postal officiel. Formule déterministe
 * et réversible sur les bornes jouables connues (lib/worldBounds.ts), format "{lettre}{2
 * chiffres}" (ex: "B27"). Chaque code pointe vers le CENTRE calculé d'une cellule d'environ
 * 308x300 unités de jeu : aucune correspondance postal/lieu n'est inventée, tout est dérivé
 * mathématiquement des coordonnées réelles du serveur (même convention que les systèmes
 * "postal" courants sur les serveurs FiveM RP).
 */

const COLS = 26;
const ROWS = 40;

const { xMin, xMax, yMin, yMax } = WORLD_BOUNDS;
const CELL_W = (xMax - xMin) / COLS;
const CELL_H = (yMax - yMin) / ROWS;

export type WorldPoint = { x: number; y: number };

export function encodePostal(x: number, y: number): string {
  const col = Math.min(COLS - 1, Math.max(0, Math.floor((x - xMin) / CELL_W)));
  const row = Math.min(ROWS - 1, Math.max(0, Math.floor((y - yMin) / CELL_H)));
  return `${String.fromCharCode(65 + col)}${String(row).padStart(2, "0")}`;
}

export function decodePostal(code: string): WorldPoint | null {
  const match = /^([A-Z])(\d{2})$/.exec(code.trim().toUpperCase());
  if (!match) return null;
  const col = match[1].charCodeAt(0) - 65;
  const row = Number(match[2]);
  if (row >= ROWS) return null;
  return { x: xMin + (col + 0.5) * CELL_W, y: yMin + (row + 0.5) * CELL_H };
}

export function isValidPostalFormat(code: string): boolean {
  return decodePostal(code) !== null;
}

/** Suggestions de codes postaux commençant par la saisie (recherche purement locale, pas d'appel réseau). */
export function searchPostals(query: string, limit = 8): string[] {
  const q = query.trim().toUpperCase();
  if (!q) return [];
  const out: string[] = [];
  for (let c = 0; c < COLS && out.length < limit; c++) {
    for (let r = 0; r < ROWS && out.length < limit; r++) {
      const code = `${String.fromCharCode(65 + c)}${String(r).padStart(2, "0")}`;
      if (code.startsWith(q)) out.push(code);
    }
  }
  return out;
}

export function distance(a: WorldPoint, b: WorldPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
