import { NextResponse } from "next/server";
import { getSession, isStaff } from "@/lib/auth";
import { restartRemoteBot } from "@/lib/remotePanel";

export async function POST() {
  const session = await getSession();
  if (!isStaff(session)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const result = await restartRemoteBot();
  return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}
