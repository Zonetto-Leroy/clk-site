import { NextResponse } from "next/server";
import { getSession, isVerifiedMember } from "@/lib/auth";
import { fetchHierarchy } from "@/lib/discord";

export async function GET() {
  const session = await getSession();
  if (!isVerifiedMember(session)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const hierarchy = await fetchHierarchy();
  return NextResponse.json(hierarchy);
}
