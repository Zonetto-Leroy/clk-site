import { NextResponse } from "next/server";
import { getSession, isStaff } from "@/lib/auth";
import { postChannelMessage, type DiscordEmbed } from "@/lib/discord";
import { buildSessionDescription } from "@/lib/parseSessionDescription";
import type { SessionRegion } from "@/lib/sessionRsvp";

const SESSIONS_CHANNEL_ID = process.env.SESSIONS_CHANNEL_ID;
const VALID_REGIONS: SessionRegion[] = ["Nord", "Sud"];
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://clk-site.vercel.app";

export async function POST(request: Request) {
  const session = await getSession();
  if (!isStaff(session)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  if (!SESSIONS_CHANNEL_ID) {
    return NextResponse.json({ error: "SESSIONS_CHANNEL_ID non configuré" }, { status: 503 });
  }

  const body = await request.json();
  const title = String(body?.title || "").trim();
  const date = String(body?.date || "").trim();
  if (!title || !date) {
    return NextResponse.json({ error: "Le titre et la date sont obligatoires" }, { status: 400 });
  }
  if (!VALID_REGIONS.includes(body?.region)) {
    return NextResponse.json({ error: "Région requise (Nord ou Sud)" }, { status: 400 });
  }

  const description = buildSessionDescription(
    [
      { label: "Date", icon: "🗓️", value: date },
      { label: "Heure", icon: "⏰", value: String(body?.heure || "") },
      { label: "Organisateur", icon: "👤", value: String(body?.organisateur || "") },
      { label: "Serveur", icon: "📍", value: String(body?.serveur || "") },
      { label: "Type de session", icon: "🎯", value: String(body?.type || "") },
      { label: "Région", icon: "🧭", value: body.region },
    ],
    String(body?.description || "")
  );

  const embed: DiscordEmbed = {
    title,
    description,
    color: 0x0a1f44,
    thumbnail: { url: `${SITE_URL}/logo.png` },
    footer: { text: "California Law Keepers", icon_url: `${SITE_URL}/logo.png` },
    timestamp: new Date().toISOString(),
  };

  const result = await postChannelMessage(SESSIONS_CHANNEL_ID, [embed]);
  if (!result.ok) {
    return NextResponse.json({ error: result.error || "Échec de la publication sur Discord" }, { status: 502 });
  }
  return NextResponse.json({ ok: true, id: result.id });
}
