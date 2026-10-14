import { NextResponse } from "next/server";
import { getSession, isStaff } from "@/lib/auth";
import { enqueueReportAction, REPORT_ACTIONS, type ReportAction } from "@/lib/reports";

/** Ne fait qu'empiler l'action — c'est le bot CLK-Guardian qui l'applique réellement à son
 * prochain passage (toutes les ~5s), voir pollAppActions côté bot. Pas de résultat immédiat. */
export async function POST(request: Request, { params }: { params: Promise<{ uid: string }> }) {
  const session = await getSession();
  if (!isStaff(session)) return NextResponse.json({ error: "Réservé au staff." }, { status: 403 });

  const { uid } = await params;
  const body = await request.json();
  const action = body?.action as ReportAction;
  if (!REPORT_ACTIONS.includes(action)) {
    return NextResponse.json({ error: "Action invalide." }, { status: 400 });
  }
  if (action === "reply" && !body?.message?.trim()) {
    return NextResponse.json({ error: "Message requis." }, { status: 400 });
  }

  const ok = await enqueueReportAction({
    uid,
    action,
    staffDiscordId: session!.discordId,
    staffName: session!.displayName,
    message: body?.message,
  });
  if (!ok) return NextResponse.json({ error: "Base indisponible (Redis manquant)." }, { status: 503 });
  return NextResponse.json({ ok: true, queued: true });
}
