import { NextResponse } from "next/server";
import { getSession, isVerifiedMember } from "@/lib/auth";
import { voteSuggestion } from "@/lib/suggestions";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!isVerifiedMember(session) || !session) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();
  const direction = body?.direction === "down" ? "down" : "up";

  const suggestion = await voteSuggestion(id, session.discordId, direction);
  if (!suggestion) return NextResponse.json({ error: "Suggestion introuvable." }, { status: 404 });
  return NextResponse.json({ suggestion });
}
