const REMOTE_PANEL_URL = process.env.REMOTE_PANEL_URL?.replace(/\/$/, "");
const REMOTE_PANEL_USER = process.env.REMOTE_PANEL_USER;
const REMOTE_PANEL_PASS = process.env.REMOTE_PANEL_PASS;

function authHeader(): Record<string, string> {
  if (!REMOTE_PANEL_USER || !REMOTE_PANEL_PASS) return {};
  const token = Buffer.from(`${REMOTE_PANEL_USER}:${REMOTE_PANEL_PASS}`).toString("base64");
  return { Authorization: `Basic ${token}` };
}

export type BotStatus = {
  online: boolean;
  label?: string;
  uptime?: number;
  restarts?: number;
};

/**
 * Pont vers le panel (control-panel/server.js) qui tourne sur la machine hebergeant le bot
 * CLK-Guardian en prod (YorkHost) — authentifie avec un secret partage (Basic Auth), voir
 * .env.local.example. Le site reste la seule facon "staff" d'y acceder : le panel lui-meme
 * n'a pas besoin d'etre ouvert au public au-dela de cet appel serveur a serveur.
 */
export async function getRemoteBotStatus(): Promise<BotStatus | null> {
  if (!REMOTE_PANEL_URL) return null;
  try {
    const res = await fetch(`${REMOTE_PANEL_URL}/api/bot/status`, {
      headers: authHeader(),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function restartRemoteBot(): Promise<{ ok: boolean; message: string }> {
  if (!REMOTE_PANEL_URL) return { ok: false, message: "REMOTE_PANEL_URL non configuré." };
  try {
    const res = await fetch(`${REMOTE_PANEL_URL}/api/bot/restart`, {
      method: "POST",
      headers: authHeader(),
      signal: AbortSignal.timeout(15000),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) return { ok: false, message: data?.error || `Erreur ${res.status}` };
    return { ok: true, message: "Bot redémarré." };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Erreur réseau." };
  }
}
