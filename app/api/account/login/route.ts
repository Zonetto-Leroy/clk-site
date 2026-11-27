import { NextResponse } from "next/server";
import { createSessionToken, SESSION_COOKIE_NAME, SESSION_DURATION_SECONDS } from "@/lib/auth";
import { verifyPassword } from "@/lib/accounts";
import { buildSessionFromGuild } from "@/lib/discordSession";

/**
 * Connexion par email/mot de passe — alternative a l'OAuth Discord pour un compte deja
 * lie (voir /api/account/set-password). Les roles sont revalides ici via le bot a chaque
 * connexion (pas de cache) : un depart du serveur ou un changement de grade est repercute
 * immediatement, exactement comme si on repassait par Discord.
 */
export async function POST(request: Request) {
  const body = await request.json();
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!email || !password) {
    return NextResponse.json({ error: "Email et mot de passe requis." }, { status: 400 });
  }

  const account = await verifyPassword(email, password);
  if (!account) {
    return NextResponse.json({ error: "Email ou mot de passe incorrect." }, { status: 401 });
  }
  if (!account.emailVerified) {
    return NextResponse.json({ error: "Vérifie ton adresse email avant de te connecter (lien envoyé à l'inscription)." }, { status: 403 });
  }

  const session = await buildSessionFromGuild(account.discordId);
  if (!session) {
    return NextResponse.json({ error: "Tu ne fais plus partie du serveur Discord CLK." }, { status: 403 });
  }

  const token = await createSessionToken(session);

  const response = NextResponse.json({ token, displayName: session.displayName });
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_DURATION_SECONDS,
    path: "/",
  });
  return response;
}
