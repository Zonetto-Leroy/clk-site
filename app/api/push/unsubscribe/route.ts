import { NextResponse } from "next/server";
import { removeSubscription } from "@/lib/push";

export async function POST(request: Request) {
  const body = await request.json();
  if (!body?.endpoint) {
    return NextResponse.json({ error: "endpoint manquant" }, { status: 400 });
  }

  await removeSubscription(body.endpoint);
  return NextResponse.json({ ok: true });
}
