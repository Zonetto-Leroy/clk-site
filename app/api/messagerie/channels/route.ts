import { NextResponse } from "next/server";
import { getSession, isStaff, isVerifiedMember } from "@/lib/auth";
import { listChannels, createChannel } from "@/lib/chat";
import { resolveChannelsAccess } from "@/lib/messagerieAccess";

export async function GET() {
  const session = await getSession();
  if (!isVerifiedMember(session)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const channels = await listChannels("members");
  const access = await resolveChannelsAccess(
    channels,
    session!.roles.map((r) => r.id)
  );

  const visible = channels
    .filter((c) => access.get(c.id)?.canView ?? true)
    .map((c) => ({ ...c, canSend: access.get(c.id)?.canSend ?? true }));

  return NextResponse.json({ channels: visible });
}

/** Création de salon réservée au staff — les membres consultent et écrivent, ils ne gèrent pas la structure. */
export async function POST(request: Request) {
  const session = await getSession();
  if (!isStaff(session)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const body = await request.json();
  if (!body?.name) return NextResponse.json({ error: "Nom manquant" }, { status: 400 });

  const channel = await createChannel(body.name, "members", body.discordChannelId || null);
  if (!channel) {
    return NextResponse.json({ error: "Impossible de créer le salon" }, { status: 503 });
  }
  return NextResponse.json({ channel });
}
