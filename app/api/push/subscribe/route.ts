import { NextResponse } from "next/server";
import { saveSubscription } from "@/lib/push";

export async function POST(request: Request) {
  const body = await request.json();
  if (!body?.endpoint || !body?.keys?.p256dh || !body?.keys?.auth) {
    return NextResponse.json({ error: "Abonnement invalide" }, { status: 400 });
  }

  const ok = await saveSubscription({ endpoint: body.endpoint, keys: body.keys });
  if (!ok) {
    return NextResponse.json({ error: "Notifications non configurées sur le serveur" }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
