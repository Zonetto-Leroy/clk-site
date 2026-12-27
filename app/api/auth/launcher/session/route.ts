import { after, NextRequest, NextResponse } from "next/server";
import { discordAvatarUrl, fetchDiscordUser } from "@/lib/discord";
import { readSession, recordUser, refuse, requireWhitelisted, signSession } from "@/lib/launcher";

const DISCORD_API = "https://discord.com/api/v10";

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

/**
 * Connexion du Launcher CLK. Corps : { code, verifier } juste après Discord, ou { token } pour
 * reprendre une connexion mémorisée. La WL est revérifiée à chaque appel.
 * 401 = à reconnecter, 403 = pas WL. "version" du launcher : facultatif, dans les deux cas.
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  try {
    let id: string | null = null;
    if (typeof body?.code === "string" && typeof body?.verifier === "string") {
      id = await userFromCode(body.code, body.verifier);
    } else if (typeof body?.token === "string") {
      id = await readSession(body.token);
    }
    if (!id) return refuse(401, "Connexion expirée, reconnecte-toi avec Discord.");

    const member = await requireWhitelisted(id);
    if (member instanceof NextResponse) return member;

    const profile = {
      name: member.nick || member.user.global_name || member.user.username,
      avatar: discordAvatarUrl(member.user),
    };
    // après la réponse : une panne de la base ne retarde ni ne bloque la connexion
    after(() => recordUser(id, profile, body.version));
    return NextResponse.json({ token: await signSession(id), ...profile });
  } catch (err) {
    console.error("[auth/launcher/session] échec :", err);
    return refuse(502, "Discord ne répond pas. Réessaie dans un instant.");
  }
}
