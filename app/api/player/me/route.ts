import { NextResponse } from "next/server";
import { getSession, isVerifiedMember } from "@/lib/auth";
import { fetchPlayerData } from "@/lib/fivemPlayerData";

export async function GET() {
  const session = await getSession();
  if (!isVerifiedMember(session)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const result = await fetchPlayerData(session!.discordId);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json(result.data);
}
