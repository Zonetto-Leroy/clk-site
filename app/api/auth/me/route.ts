import { NextResponse } from "next/server";
import { getSession, isStaff, isVerifiedMember } from "@/lib/auth";
import { getAccountByDiscordId } from "@/lib/accounts";

/** Identité + permissions du membre connecté — utilisé par l'appli desktop, qui ne peut
 * pas lire les variables d'environnement du site (STAFF_ROLE_ID...) pour le calculer elle-même. */
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Non connecté" }, { status: 403 });

  const account = await getAccountByDiscordId(session.discordId);
  const dispatcherRoleId = process.env.DISPATCHER_ROLE_ID;
  const isDispatcher = Boolean(dispatcherRoleId && session.roles.some((r) => r.id === dispatcherRoleId));

  return NextResponse.json({
    discordId: session.discordId,
    displayName: session.displayName,
    avatarUrl: session.avatarUrl,
    isVerifiedMember: isVerifiedMember(session),
    isStaff: isStaff(session),
    canEditPatrol: isStaff(session) || isDispatcher,
    topRole: session.topRole,
    hasAccount: Boolean(account),
  });
}
