import { NextResponse } from "next/server";
import { getRedis } from "@/lib/redis";
import { buildSessionFromGuild } from "@/lib/discordSession";
import { isMatriculeLocked, normalizeMatricule, verifyMdtCredentials } from "@/lib/mdtAccounts";
import { computeMdtAccess, createMdtToken, MDT_COOKIE_NAME, MDT_SESSION_SECONDS } from "@/lib/mdtAuth";

/** Connexion au terminal MDT : identifiant + mot de passe créés avec /dispatch-account sur Discord. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const matricule = normalizeMatricule(typeof body?.matricule === "string" ? body.matricule : "");
  const password = typeof body?.password === "string" ? body.password : "";

  if (!matricule || !password) {
    return NextResponse.json({ error: "Identifiant et mot de passe requis." }, { status: 400 });
  }
  if (!getRedis()) {
    return NextResponse.json({ error: "Terminal indisponible (base de données non configurée)." }, { status: 503 });
  }
  if (await isMatriculeLocked(matricule)) {
    return NextResponse.json({ error: "Trop de tentatives. Identifiant verrouillé 15 minutes." }, { status: 429 });
  }

  const account = await verifyMdtCredentials(matricule, password);
  if (!account) {
    return NextResponse.json({ error: "Identifiant ou mot de passe incorrect." }, { status: 401 });
  }

  const session = await buildSessionFromGuild(account.discordId);
  if (!session) {
    return NextResponse.json({ error: "Cet identifiant n'appartient plus à un membre du Discord CLK." }, { status: 403 });
  }
  const access = computeMdtAccess(session);
  if (!access) {
    return NextResponse.json({ error: "Tes rôles actuels ne donnent pas accès au terminal." }, { status: 403 });
  }

  const token = await createMdtToken({ ...session, matricule: account.matricule, access, passwordStamp: account.passwordUpdatedAt });
  const response = NextResponse.json({ ok: true, matricule: account.matricule, access });
  response.cookies.set(MDT_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: MDT_SESSION_SECONDS,
    path: "/",
  });
  return response;
}
