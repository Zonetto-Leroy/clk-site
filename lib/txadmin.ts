import { io } from "socket.io-client";

const TXADMIN_URL = process.env.TXADMIN_URL?.replace(/\/$/, "");
const TXADMIN_USERNAME = process.env.TXADMIN_USERNAME;
const TXADMIN_PASSWORD = process.env.TXADMIN_PASSWORD;

export type TxAdminStatus = {
  online: boolean;
  status: "ONLINE" | "OFFLINE" | "PARTIAL";
  playerCount: number | null;
  playerSlots: number | null;
  projectName: string | null;
  /** Depuis combien de temps le processus FXServer tourne, en millisecondes. */
  uptimeMs: number | null;
  /** Pseudos des joueurs connectés (nom serveur), plafonné côté appelant si besoin. */
  playerNames: string[];
  /** Millisecondes avant le prochain redémarrage programmé — null si aucun de prévu. */
  nextRestartMs: number | null;
  /** Mode de whitelist tel que rapporté par txAdmin (ex: "discordRoles", "disabled"). */
  whitelistMode: string | null;
};

type TxAdminSession = { cookie: string; csrfToken: string };

/** Se connecte avec le compte admin txAdmin configuré et retourne le cookie de session + le jeton CSRF. */
async function loginSession(): Promise<TxAdminSession | null> {
  if (!TXADMIN_URL || !TXADMIN_USERNAME || !TXADMIN_PASSWORD) return null;

  try {
    const res = await fetch(`${TXADMIN_URL}/auth/password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: TXADMIN_USERNAME, password: TXADMIN_PASSWORD }),
    });
    if (!res.ok) return null;

    const data = await res.json();
    if (!data?.csrfToken) return null;

    const rawCookies = res.headers.getSetCookie?.() ?? [];
    if (rawCookies.length === 0) return null;
    const cookie = rawCookies.map((c) => c.split(";")[0]).join("; ");

    return { cookie, csrfToken: data.csrfToken };
  } catch {
    return null;
  }
}

type TxAdminStatusEvent = {
  server?: { health?: string; uptime?: number; whitelist?: string };
  scheduler?: { nextRelativeMs?: number; nextSkip?: boolean };
};
type TxAdminPlayer = { displayName?: string };
type TxAdminPlayerlistEvent = Array<{ type: string; playerlist?: TxAdminPlayer[] }>;

/**
 * Statut du serveur via le canal temps réel de txAdmin (le même que celui utilisé par son
 * dashboard) : pas de route REST simple pour ça, et le jeton dédié à /host/status (réservé à
 * certains hébergeurs comme ZAP-Hosting) n'est pas disponible sur cet hébergement Pterodactyl.
 * On se connecte donc brièvement en tant qu'admin (même identifiants que getResources) et on
 * écoute les évènements "status" (santé du serveur) et "playerlist" (nombre de joueurs connectés).
 */
export async function getServerStatus(): Promise<TxAdminStatus | null> {
  const session = await loginSession();
  if (!session || !TXADMIN_URL) return null;

  return new Promise((resolve) => {
    let settled = false;
    let statusEvent: TxAdminStatusEvent | null = null;
    let playerNames: string[] = [];
    let playerlistReceived = false;

    const socket = io(TXADMIN_URL, {
      path: "/socket.io",
      transports: ["polling"],
      upgrade: false,
      extraHeaders: { Cookie: session.cookie },
      query: { rooms: ["status", "playerlist"], uiVersion: "8.0.1" },
    });

    const finish = (result: TxAdminStatus | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.disconnect();
      resolve(result);
    };

    const buildResult = (): TxAdminStatus | null => {
      const health = statusEvent?.server?.health;
      if (!health) return null;
      const status = health === "ONLINE" || health === "OFFLINE" ? health : "PARTIAL";
      const scheduler = statusEvent?.scheduler;
      return {
        online: status === "ONLINE",
        status,
        playerCount: playerNames.length,
        playerSlots: null,
        projectName: null,
        uptimeMs: statusEvent?.server?.uptime ?? null,
        playerNames,
        nextRestartMs:
          scheduler && !scheduler.nextSkip && typeof scheduler.nextRelativeMs === "number"
            ? scheduler.nextRelativeMs
            : null,
        whitelistMode: statusEvent?.server?.whitelist ?? null,
      };
    };

    const maybeFinish = () => {
      if (statusEvent && playerlistReceived) finish(buildResult());
    };

    socket.on("status", (data: TxAdminStatusEvent) => {
      statusEvent = data;
      maybeFinish();
    });

    socket.on("playerlist", (events: TxAdminPlayerlistEvent) => {
      const full = events.find((e) => e.type === "fullPlayerlist");
      if (full && Array.isArray(full.playerlist)) {
        playerNames = full.playerlist.map((p) => p.displayName).filter((n): n is string => Boolean(n));
      }
      playerlistReceived = true;
      maybeFinish();
    });

    socket.on("connect_error", () => finish(null));

    const timer = setTimeout(() => finish(buildResult()), 6000);
  });
}

export type TxAdminResource = {
  name: string;
  status: string;
  version: string;
  author: string;
  description: string;
};

export type TxAdminResourceGroup = {
  subPath: string;
  resources: TxAdminResource[];
};

/**
 * Liste des ressources — la page /legacy/resources embarque les données en JSON
 * (base64) dans le HTML plutôt que de les exposer via une vraie route JSON.
 */
export async function getResources(): Promise<TxAdminResourceGroup[] | null> {
  const session = await loginSession();
  if (!session || !TXADMIN_URL) return null;

  try {
    const res = await fetch(`${TXADMIN_URL}/legacy/resources`, {
      headers: { Cookie: session.cookie },
      cache: "no-store",
    });
    if (!res.ok) return null;

    const html = await res.text();
    const match = html.match(/const resGroupsJS = JSON\.parse\(atob\(`([^`]+)`\)\)/);
    if (!match) return null;

    const decoded = Buffer.from(match[1], "base64").toString("utf-8");
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

export type TxAdminActionResult = { ok: boolean; message: string };

export type ResourceAction = "start_res" | "restart_res" | "stop_res" | "ensure_res";

/** Démarre/redémarre/arrête une ressource précise (pas tout le serveur). */
export async function sendResourceCommand(
  action: ResourceAction,
  resourceName: string
): Promise<TxAdminActionResult> {
  const session = await loginSession();
  if (!session || !TXADMIN_URL) {
    return { ok: false, message: "Connexion à txAdmin impossible — identifiants non configurés." };
  }

  try {
    const res = await fetch(`${TXADMIN_URL}/fxserver/commands`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: session.cookie,
        "x-txadmin-csrftoken": session.csrfToken,
      },
      body: JSON.stringify({ action, parameter: resourceName }),
    });
    const data = await res.json();
    return { ok: data?.type !== "error", message: data?.msg || "Réponse inattendue de txAdmin." };
  } catch {
    return { ok: false, message: "Erreur réseau lors de la communication avec txAdmin." };
  }
}

/** Redémarre le serveur FiveM via txAdmin. Coupe tous les joueurs connectés. */
export async function restartServer(): Promise<TxAdminActionResult> {
  const session = await loginSession();
  if (!session || !TXADMIN_URL) {
    return { ok: false, message: "Connexion à txAdmin impossible — identifiants non configurés." };
  }

  try {
    const res = await fetch(`${TXADMIN_URL}/fxserver/controls`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: session.cookie,
        "x-txadmin-csrftoken": session.csrfToken,
      },
      body: JSON.stringify({ action: "restart" }),
    });
    const data = await res.json();
    return { ok: data?.type !== "error", message: data?.msg || "Réponse inattendue de txAdmin." };
  } catch {
    return { ok: false, message: "Erreur réseau lors de la communication avec txAdmin." };
  }
}
