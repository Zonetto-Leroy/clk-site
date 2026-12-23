import { NextRequest, NextResponse } from "next/server";
import { SignJWT, jwtVerify } from "jose";
import { discordAvatarUrl, fetchDiscordUser, type DiscordUser } from "@/lib/discord";

const DISCORD_API = "https://discord.com/api/v10";

// Mêmes règles que le serveur FiveM (clk-core/config/server.lua) : à modifier aux deux endroits.
const ALLOWED_ROLES = ["1405073043390201917" /* WL */, "1550835270738387084" /* staff CLK */];
const OWNERS = ["810949505221787679", "837780218407419975"];

/** Clé distincte de celle du site : une session launcher ne peut pas servir de cookie clk_session. */
function launcherKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET manquant");
  return new TextEncoder().encode(`${secret}:launcher`);
}

const refuse = (status: number, message: string) => NextResponse.json({ message }, { status });

/** Échange le code Discord (PKCE). null = code invalide ou expiré. */
async function userFromCode(code: string, verifier: string): Promise<string | null> {
  const res = await fetch(`${DISCORD_API}/oauth2/token`, {
    method: "POST",
    body: new URLSearchParams({
      client_id: process.env.DISCORD_CLIENT_ID!,
      client_secret: process.env.DISCORD_CLIENT_SECRET!,
      grant_type: "authorization_code",
      code,
      code_verifier: verifier,
      redirect_uri: process.env.DISCORD_REDIRECT_URI!,
    }),
  });
  if (res.status === 400) return null;
  if (!res.ok) throw new Error(`échange OAuth Discord (${res.status})`);
  return (await fetchDiscordUser((await res.json()).access_token)).id;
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

/**
 * Connexion du Launcher CLK. Corps : { code, verifier } juste après Discord, ou { token } pour
 * reprendre une connexion mémorisée. La WL est revérifiée à chaque appel.
 * 401 = à reconnecter, 403 = pas WL.
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  try {
    let id: string | null = null;
    if (typeof body?.code === "string" && typeof body?.verifier === "string") {
      id = await userFromCode(body.code, body.verifier);
    } else if (typeof body?.token === "string") {
      const session = await jwtVerify(body.token, launcherKey(), { algorithms: ["HS256"] }).catch(() => null);
      id = session?.payload.sub ?? null;
    }
    if (!id) return refuse(401, "Connexion expirée, reconnecte-toi avec Discord.");

    const member = await fetchMember(id);
    if (!member) return refuse(403, "Tu n'es pas sur le Discord CLK. Rejoins-le et passe l'entretien d'entrée.");
    if (!OWNERS.includes(id) && !member.roles.some((role) => ALLOWED_ROLES.includes(role))) {
      return refuse(403, "Tu n'es pas encore WL. Passe l'entretien d'entrée sur notre Discord.");
    }

    const token = await new SignJWT()
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(id)
      .setIssuedAt()
      .setExpirationTime("90d")
      .sign(launcherKey());
    return NextResponse.json({
      token,
      name: member.nick || member.user.global_name || member.user.username,
      avatar: discordAvatarUrl(member.user),
    });
  } catch (err) {
    console.error("[auth/launcher/session] échec :", err);
    return refuse(502, "Discord ne répond pas. Réessaie dans un instant.");
  }
}
