import POSTALS from "./clkPostals.json";

/**
 * Postals CLK : les 744 points de la ressource postal du serveur (postalzip, `new-postals.json`),
 * les mêmes que le HUD « Adresse » en jeu et que les lieux du bot (clk-playerdata). Chaque postal
 * est un point [code, x, y] ; une position prend le code du point le plus proche, comme en jeu.
 * Pour mettre à jour : régénérer `lib/clkPostals.json` depuis le `new-postals.json` du serveur.
 */

export type WorldPoint = { x: number; y: number };

type PostalPoint = { code: string; x: number; y: number };

const POINTS: PostalPoint[] = (POSTALS as [string, number, number][]).map(([code, x, y]) => ({ code, x, y }));

// Saisie insensible à la casse ("7d12", "port-01") ; le code garde sa graphie officielle ("1A02a").
const BY_CODE = new Map(POINTS.map((p) => [p.code.toUpperCase(), p]));

export function encodePostal(x: number, y: number): string {
  let best = POINTS[0];
  let bestD = Infinity;
  for (const p of POINTS) {
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best.code;
}

/** Code officiel d'une saisie, ou null si ce postal n'existe pas. */
export function normalizePostal(code: string): string | null {
  return BY_CODE.get(code.trim().toUpperCase())?.code ?? null;
}

export function decodePostal(code: string): WorldPoint | null {
  const p = BY_CODE.get(code.trim().toUpperCase());
  return p ? { x: p.x, y: p.y } : null;
}

export function isValidPostalFormat(code: string): boolean {
  return BY_CODE.has(code.trim().toUpperCase());
}

/** Suggestions de postals commençant par la saisie (recherche purement locale, pas d'appel réseau). */
export function searchPostals(query: string, limit = 8): string[] {
  const q = query.trim().toUpperCase();
  if (!q) return [];
  const out: string[] = [];
  for (const p of POINTS) {
    if (p.code.toUpperCase().startsWith(q)) out.push(p.code);
    if (out.length >= limit) break;
  }
  return out;
}

export function distance(a: WorldPoint, b: WorldPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
