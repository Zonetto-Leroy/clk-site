import { NextResponse } from "next/server";
import {
  computeTopRole,
  discordAvatarUrl,
  fetchGuildMemberByBotToken,
  fetchGuildRoles,
  roleColorToHex,
} from "@/lib/discord";
import { createSessionToken, SESSION_COOKIE_NAME, SESSION_DURATION_SECONDS, type SessionRole } from "@/lib/auth";
import { verifyPassword } from "@/lib/accounts";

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

  const member = await fetchGuildMemberByBotToken(account.discordId);
  if (!member) {
    return NextResponse.json({ error: "Tu ne fais plus partie du serveur Discord CLK." }, { status: 403 });
  }

  let roles: SessionRole[] = [];
  let topRole: SessionRole | null = null;

  if (member.roleIds.length) {
    const guildRoles = await fetchGuildRoles();
    const roleById = new Map(guildRoles.map((r) => [r.id, r]));

    roles = member.roleIds
      .map((id) => roleById.get(id))
      .filter((r): r is NonNullable<typeof r> => Boolean(r) && !r!.managed)
      .sort((a, b) => b.position - a.position)
      .map((r) => ({ id: r.id, name: r.name, color: roleColorToHex(r.color), position: r.position }));

    const top = computeTopRole(member.roleIds, guildRoles);
    topRole = top ? { id: top.id, name: top.name, color: roleColorToHex(top.color), position: top.position } : null;
  }

  const token = await createSessionToken({
    discordId: account.discordId,
    username: member.user.username,
    displayName: member.nick || member.user.global_name || member.user.username,
    avatarUrl: discordAvatarUrl(member.user),
    isMember: true,
    roles,
    topRole,
  });

  const response = NextResponse.json({ token, displayName: member.nick || member.user.global_name || member.user.username });
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_DURATION_SECONDS,
    path: "/",
  });
  return response;
}
