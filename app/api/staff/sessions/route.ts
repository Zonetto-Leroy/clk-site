import { NextResponse } from "next/server";
import { getSession, isStaff } from "@/lib/auth";
import { postChannelMessage, type DiscordEmbed } from "@/lib/discord";
import { createSession, setSessionDiscordMessageId } from "@/lib/sessions";
import { broadcastPush } from "@/lib/push";
import type { SessionRegion } from "@/lib/sessionRsvp";

const SESSIONS_CHANNEL_ID = process.env.SESSIONS_CHANNEL_ID;
const VALID_REGIONS: SessionRegion[] = ["Nord", "Sud"];
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://clk-site.vercel.app";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || !isStaff(session)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const body = await request.json();
  const title = String(body?.title || "").trim();
  const date = String(body?.date || "").trim();
  if (!title || !date) {
    return NextResponse.json({ error: "Le titre et la date sont obligatoires" }, { status: 400 });
  }
  if (!VALID_REGIONS.includes(body?.region)) {
    return NextResponse.json({ error: "Région requise (Nord ou Sud)" }, { status: 400 });
  }

  const siteSession = await createSession({
    title,
    date,
    heure: String(body?.heure || ""),
    organisateur: String(body?.organisateur || ""),
    serveur: String(body?.serveur || ""),
    type: String(body?.type || ""),
    region: body.region,
    description: String(body?.description || ""),
    discordMessageId: null,
    createdBy: session.discordId,
  });
  if (!siteSession) {
    return NextResponse.json({ error: "Sessions RP non configurées (base Redis manquante)" }, { status: 503 });
  }

  // Le détail de la session vit sur le site — Discord ne reçoit qu'un pointeur, pas l'embed complet.
  if (SESSIONS_CHANNEL_ID) {
    const embed: DiscordEmbed = {
      title: "📢 Nouvelle session RP publiée",
      description: `**${title}**\n${date}${siteSession.heure ? ` — ${siteSession.heure}` : ""}\n\nInscris-toi directement sur le site : [${SITE_URL.replace(/^https?:\/\//, "")}/sessions](${SITE_URL}/sessions)`,
      url: `${SITE_URL}/sessions`,
      color: 0x0a1f44,
      thumbnail: { url: `${SITE_URL}/logo.png` },
      footer: { text: "California Law Keepers", icon_url: `${SITE_URL}/logo.png` },
      timestamp: new Date().toISOString(),
    };
    const posted = await postChannelMessage(SESSIONS_CHANNEL_ID, [embed]);
    if (posted.ok && posted.id) {
      siteSession.discordMessageId = posted.id;
      await setSessionDiscordMessageId(siteSession.id, posted.id);
    }
  }

  await broadcastPush({ title: "Nouvelle session RP", body: title, url: "/sessions" });

  return NextResponse.json({ ok: true, session: siteSession });
}
