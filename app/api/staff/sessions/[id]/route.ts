import { NextResponse } from "next/server";
import { getSession, isStaff } from "@/lib/auth";
import { deleteChannelMessage } from "@/lib/discord";
import { deleteAllRsvps } from "@/lib/sessionRsvp";

const SESSIONS_CHANNEL_ID = process.env.SESSIONS_CHANNEL_ID;

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!isStaff(session)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  if (!SESSIONS_CHANNEL_ID) {
    return NextResponse.json({ error: "SESSIONS_CHANNEL_ID non configuré" }, { status: 503 });
  }

  const { id } = await params;
  const result = await deleteChannelMessage(SESSIONS_CHANNEL_ID, id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error || "Échec de la suppression sur Discord" }, { status: 502 });
  }

  await deleteAllRsvps(id);
  return NextResponse.json({ ok: true });
}
