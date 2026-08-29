import { NextResponse } from "next/server";
import { getSession, isStaff } from "@/lib/auth";
import { postChannelMessage } from "@/lib/discord";
import { createSession, setSessionDiscordMessageId } from "@/lib/sessions";
import { broadcastPush } from "@/lib/push";
import { parseSessionInput } from "@/lib/sessionInput";
import { buildSessionAnnouncementEmbed } from "@/lib/sessionAnnouncement";

const SESSIONS_CHANNEL_ID = process.env.SESSIONS_CHANNEL_ID;

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || !isStaff(session)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const parsed = parseSessionInput(await request.json());
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const siteSession = await createSession({
    ...parsed.data,
    discordMessageId: null,
    createdBy: session.discordId,
  });
  if (!siteSession) {
    return NextResponse.json({ error: "Sessions RP non configurées (base Redis manquante)" }, { status: 503 });
  }

  // Le détail de la session vit sur le site — Discord ne reçoit qu'un pointeur, pas l'embed complet.
  if (SESSIONS_CHANNEL_ID) {
    const embed = buildSessionAnnouncementEmbed(siteSession);
    const posted = await postChannelMessage(SESSIONS_CHANNEL_ID, [embed]);
    if (posted.ok && posted.id) {
      siteSession.discordMessageId = posted.id;
      await setSessionDiscordMessageId(siteSession.id, posted.id);
    }
  }

  await broadcastPush({ title: "Nouvelle session RP", body: siteSession.title, url: "/sessions" });

  return NextResponse.json({ ok: true, session: siteSession });
}
