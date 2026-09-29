import { NextResponse } from "next/server";
import { getSession, isVerifiedMember } from "@/lib/auth";
import { heartbeat, listOnline } from "@/lib/presence";

export async function GET() {
  const session = await getSession();
  if (!isVerifiedMember(session)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const members = await listOnline();
  return NextResponse.json({ members });
}

export async function POST() {
  const session = await getSession();
  if (!isVerifiedMember(session) || !session) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  await heartbeat({
    id: session.discordId,
    displayName: session.displayName,
    avatarUrl: session.avatarUrl,
    roleName: session.topRole?.name ?? null,
    roleColor: session.topRole?.color ?? null,
  });
  return NextResponse.json({ ok: true });
}
