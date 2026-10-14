const FIVEM_URL = process.env.FIVEM_PLAYERDATA_URL?.replace(/\/$/, "");
const FIVEM_SECRET = process.env.FIVEM_PLAYERDATA_SECRET;

export type PlayerAccountData = {
  online: boolean;
  firstName: string | null;
  lastName: string | null;
  job: { label: string; grade: string } | null;
  money: number;
  bank: number;
  blackMoney: number;
  inventory: Array<{ name: string; label: string; count: number }>;
  vehicles: Array<{ plate: string; model: number | string | null; stored: boolean }>;
};

export type PlayerDataResult = { ok: true; data: PlayerAccountData } | { ok: false; status: number; error: string };

/**
 * Interroge la ressource FiveM clk-playerdata (voir California Law Keepers/clk-playerdata) —
 * même principe que lib/discord.ts côté bot pour clk-report : une ressource en jeu expose une
 * API HTTP protégée par un secret partagé (clk_playerdata_secret dans server.cfg).
 */
export async function fetchPlayerData(discordId: string): Promise<PlayerDataResult> {
  if (!FIVEM_URL || !FIVEM_SECRET) {
    return { ok: false, status: 503, error: "Intégration FiveM non configurée." };
  }

  try {
    const res = await fetch(`${FIVEM_URL}/clk-playerdata/me?discordId=${encodeURIComponent(discordId)}`, {
      headers: { Authorization: `Bearer ${FIVEM_SECRET}` },
      cache: "no-store",
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      return { ok: false, status: res.status, error: data?.error || "Erreur du serveur FiveM." };
    }
    return { ok: true, data };
  } catch {
    return { ok: false, status: 502, error: "Serveur FiveM injoignable." };
  }
}
