import { NextResponse } from "next/server";
import { getSession, isStaff } from "@/lib/auth";
import { getRemoteBotStatus } from "@/lib/remotePanel";

export async function GET() {
  const session = await getSession();
  if (!isStaff(session)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const status = await getRemoteBotStatus();
  if (!status) return NextResponse.json({ online: false, label: "panel injoignable" });
  return NextResponse.json(status);
}
