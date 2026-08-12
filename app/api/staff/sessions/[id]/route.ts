import { NextResponse } from "next/server";
import { getSession, isStaff } from "@/lib/auth";
import { deleteChannelMessage } from "@/lib/discord";
import { getSessionById, deleteSession } from "@/lib/sessions";
import { deleteAllRsvps } from "@/lib/sessionRsvp";

const SESSIONS_CHANNEL_ID = process.env.SESSIONS_CHANNEL_ID;

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!isStaff(session)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const { id } = await params;
  const siteSession = await getSessionById(id);

  // Retire aussi l'annonce Discord (best-effort : si déjà supprimée à la main, on continue quand même).
  if (siteSession?.discordMessageId && SESSIONS_CHANNEL_ID) {
    await deleteChannelMessage(SESSIONS_CHANNEL_ID, siteSession.discordMessageId);
  }

  await deleteSession(id);
  await deleteAllRsvps(id);
  return NextResponse.json({ ok: true });
}
