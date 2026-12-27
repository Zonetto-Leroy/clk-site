import { NextResponse } from "next/server";
import { SignJWT, jwtVerify } from "jose";
import type { DiscordUser } from "@/lib/discord";
import { getRedis } from "@/lib/redis";

const DISCORD_API = "https://discord.com/api/v10";

/** Les deux serveurs FiveM, mêmes noms que dans le launcher (src/main.rs). */
export const isGameServer = (server: unknown): server is string => server === "main" || server === "preprod";

// Mêmes règles que le serveur FiveM (clk-core/config/server.lua) : à modifier aux deux endroits.
const ALLOWED_ROLES = ["1405073043390201917" /* WL */, "1550835270738387084" /* staff CLK */];
const OWNERS = ["810949505221787679", "837780218407419975"];

/**
 * Clés distinctes de celle du site et l'une de l'autre : une session launcher ne peut pas servir de cookie
 * clk_session, et un ticket (vu en clair par le serveur de jeu) ne peut pas servir de session, ni l'inverse.
 */
function key(use: "launcher" | "launcher-ticket") {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET manquant");
  return new TextEncoder().encode(`${secret}:${use}`);
}

export const refuse = (status: number, message: string) => NextResponse.json({ message }, { status });

export const signSession = (id: string) =>
  new SignJWT().setProtectedHeader({ alg: "HS256" }).setSubject(id).setIssuedAt().setExpirationTime("90d").sign(key("launcher"));

/** Identifiant Discord, ou null si la session est invalide ou expirée. */
export async function readSession(token: string): Promise<string | null> {
  const session = await jwtVerify(token, key("launcher"), { algorithms: ["HS256"] }).catch(() => null);
  return session?.payload.sub ?? null;
}

const TICKET = "launcher-ticket";

/** Droit d'entrée d'une minute pour un seul serveur ; c'est lui qui refuse un jti déjà vu. */
export const signTicket = (id: string, server: string) =>
  new SignJWT()
    .setProtectedHeader({ alg: "HS256", typ: TICKET })
    .setSubject(id)
    .setAudience(server)
    .setJti(crypto.randomUUID())
    .setExpirationTime("60s")
    .sign(key(TICKET));

export async function readTicket(ticket: string, server: string) {
  const read = await jwtVerify(ticket, key(TICKET), { algorithms: ["HS256"], audience: server, typ: TICKET }).catch(() => null);
  return read?.payload ?? null;
}

/** null = pas sur le Discord CLK. Une panne de Discord lève une erreur, pour ne pas passer pour un refus. */
async function fetchMember(id: string): Promise<{ nick: string | null; roles: string[]; user: DiscordUser } | null> {
  const res = await fetch(`${DISCORD_API}/guilds/${process.env.DISCORD_GUILD_ID}/members/${id}`, {
    headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` },
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`membre Discord (${res.status})`);
  return res.json();
}

/** Le membre WL, ou la réponse de refus à renvoyer. */
export async function requireWhitelisted(id: string) {
  const member = await fetchMember(id);
  if (!member) return refuse(403, "Tu n'es pas sur le Discord CLK. Rejoins-le et passe l'entretien d'entrée.");
  if (!OWNERS.includes(id) && !member.roles.some((role) => ALLOWED_ROLES.includes(role))) {
    return refuse(403, "Tu n'es pas encore WL. Passe l'entretien d'entrée sur notre Discord.");
  }
  return member;
}

/** Dernière connexion au launcher de chaque joueur, lue par CLK Admin. */
export async function recordUser(id: string, profile: { name: string; avatar: string | null }, version: unknown) {
  const known = typeof version === "string" && /^[0-9A-Za-z._-]{1,20}$/.test(version) ? version : null;
  try {
    await getRedis()?.hset("launcher:users", { [id]: { ...profile, at: Math.floor(Date.now() / 1000), version: known } });
  } catch (err) {
    console.error("[auth/launcher/session] joueur non enregistré :", err);
  }
}
