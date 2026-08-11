import { NextResponse } from "next/server";
import { fetchSessionAnnouncements } from "@/lib/discord";
import { broadcastPush, getLastNotifiedSessionId, setLastNotifiedSessionId } from "@/lib/push";

/**
 * Appelé périodiquement par Vercel Cron (voir vercel.json) : relit la dernière
 * annonce de session RP et envoie un push si elle n'a pas déjà été notifiée.
 */
export async function GET(request: Request) {
  if (process.env.CRON_SECRET) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return new NextResponse("Unauthorized", { status: 401 });
    }
  }

  const channelId = process.env.SESSIONS_CHANNEL_ID;
  if (!channelId) return NextResponse.json({ skipped: "SESSIONS_CHANNEL_ID manquant" });

  const [latest] = await fetchSessionAnnouncements(channelId, 1);
  if (!latest) return NextResponse.json({ skipped: "aucune session" });

  const lastNotifiedId = await getLastNotifiedSessionId();
  if (lastNotifiedId === latest.id) return NextResponse.json({ skipped: "déjà notifié" });

  await broadcastPush({
    title: "Nouvelle session RP",
    body: latest.title,
    url: "/sessions",
  });
  await setLastNotifiedSessionId(latest.id);

  return NextResponse.json({ notified: latest.id });
}
