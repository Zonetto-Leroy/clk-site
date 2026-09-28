import { NextResponse } from "next/server";
import { getSession, isStaff } from "@/lib/auth";
import { setSuggestionStatus, SUGGESTION_STATUSES, type SuggestionStatus } from "@/lib/suggestions";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!isStaff(session)) return NextResponse.json({ error: "Réservé au staff." }, { status: 403 });

  const { id } = await params;
  const body = await request.json();
  const status = body?.status as SuggestionStatus;
  if (!SUGGESTION_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Statut invalide." }, { status: 400 });
  }

  const suggestion = await setSuggestionStatus(id, status);
  if (!suggestion) return NextResponse.json({ error: "Suggestion introuvable." }, { status: 404 });
  return NextResponse.json({ suggestion });
}
