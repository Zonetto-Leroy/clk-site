import { NextResponse } from "next/server";
import { getSession, isStaff } from "@/lib/auth";
import { deleteChannelMessage, editChannelMessage } from "@/lib/discord";
import { getSessionById, deleteSession, updateSession } from "@/lib/sessions";
import { deleteAllRsvps } from "@/lib/sessionRsvp";
import { parseSessionInput } from "@/lib/sessionInput";
import { buildSessionAnnouncementEmbed } from "@/lib/sessionAnnouncement";
import { isSessionPast } from "@/lib/sessionDate";

const SESSIONS_CHANNEL_ID = process.env.SESSIONS_CHANNEL_ID;

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || !isStaff(session)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const { id } = await params;
  const existing = await getSessionById(id);
  if (!existing) return NextResponse.json({ error: "Session introuvable" }, { status: 404 });
  if (isSessionPast(existing.date)) {
    return NextResponse.json({ error: "Cette session est déjà passée, elle ne peut plus être modifiée" }, { status: 403 });
  }

  const parsed = parseSessionInput(await request.json());
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  if (isSessionPast(parsed.data.date)) {
    return NextResponse.json({ error: "La nouvelle date ne peut pas être dans le passé" }, { status: 400 });
  }

  const updated = await updateSession(id, parsed.data);
  if (!updated) {
    return NextResponse.json({ error: "Sessions RP non configurées (base Redis manquante)" }, { status: 503 });
  }

  if (updated.discordMessageId && SESSIONS_CHANNEL_ID) {
    await editChannelMessage(SESSIONS_CHANNEL_ID, updated.discordMessageId, [buildSessionAnnouncementEmbed(updated)]);
  }

  return NextResponse.json({ ok: true, session: updated });
}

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
