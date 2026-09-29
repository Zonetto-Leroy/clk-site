import { NextResponse } from "next/server";
import { getSession, isStaff } from "@/lib/auth";
import { fetchGuildTextChannels } from "@/lib/discord";

/** Salons Discord disponibles pour être "liés" à un salon de la messagerie — voir
 * app/api/messagerie/channels (POST) et lib/chat.ts ChatChannel.discordChannelId. */
export async function GET() {
  const session = await getSession();
  if (!isStaff(session)) return NextResponse.json({ error: "Réservé au staff." }, { status: 403 });

  const channels = await fetchGuildTextChannels();
  return NextResponse.json({ channels: channels.map((c) => ({ id: c.id, name: c.name })) });
}
