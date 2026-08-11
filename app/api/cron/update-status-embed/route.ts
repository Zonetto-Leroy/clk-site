import { NextResponse } from "next/server";
import {
  editChannelMessage,
  findMessageByEmbedTitle,
  postChannelMessage,
  type DiscordEmbed,
} from "@/lib/discord";
import { getServerStatus } from "@/lib/txadmin";

const EMBED_TITLE = "Statut du site — California Law Keepers";
const SITE_URL = "https://clk-site.vercel.app";

/**
 * Appelé périodiquement (voir vercel.json + .github/workflows) : maintient à jour un embed
 * riche dans #status, en éditant toujours le même message plutôt que d'en reposter un à chaque fois.
 */
export async function GET(request: Request) {
  if (process.env.CRON_SECRET) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return new NextResponse("Unauthorized", { status: 401 });
    }
  }

  const channelId = process.env.STATUS_CHANNEL_ID;
  if (!channelId) return NextResponse.json({ skipped: "STATUS_CHANNEL_ID manquant" });

  const fxStatus = await getServerStatus();

  const fields: NonNullable<DiscordEmbed["fields"]> = [
    { name: "Site web", value: "🟢 En ligne", inline: true },
  ];

  if (fxStatus) {
    fields.push({
      name: "Serveur FiveM",
      value: fxStatus.online ? "🟢 En ligne" : "🔴 Hors ligne",
      inline: true,
    });
    if (fxStatus.online && fxStatus.playerCount !== null) {
      fields.push({
        name: "Joueurs",
        value: `${fxStatus.playerCount}${fxStatus.playerSlots !== null ? ` / ${fxStatus.playerSlots}` : ""}`,
        inline: true,
      });
    }
  } else {
    fields.push({ name: "Serveur FiveM", value: "❔ Non configuré", inline: true });
  }

  const embed: DiscordEmbed = {
    title: `🌐 ${EMBED_TITLE}`,
    url: SITE_URL,
    color: 0x1f8a70,
    thumbnail: { url: `${SITE_URL}/logo.png` },
    fields,
    footer: { text: "Mis à jour automatiquement" },
    timestamp: new Date().toISOString(),
  };

  const existingId = await findMessageByEmbedTitle(channelId, EMBED_TITLE);
  const result = existingId
    ? await editChannelMessage(channelId, existingId, [embed])
    : await postChannelMessage(channelId, [embed]);

  return NextResponse.json({ ...result, action: existingId ? "edited" : "created" });
}
