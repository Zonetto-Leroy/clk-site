import { NextResponse } from "next/server";
import { getSession, isStaff, canModerate } from "@/lib/auth";
import { getSuggestion, setSuggestionStatus, SUGGESTION_STATUSES, type SuggestionStatus } from "@/lib/suggestions";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!isStaff(session)) return NextResponse.json({ error: "Réservé au staff." }, { status: 403 });

  const { id } = await params;
  const body = await request.json();
  const status = body?.status as SuggestionStatus;
  if (!SUGGESTION_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Statut invalide." }, { status: 400 });
  }

  const existing = await getSuggestion(id);
  if (!existing) return NextResponse.json({ error: "Suggestion introuvable." }, { status: 404 });
  if (!canModerate(session, existing.authorTopRolePosition)) {
    return NextResponse.json({ error: "Le rôle de l'auteur est égal ou supérieur au tien." }, { status: 403 });
  }

  const suggestion = await setSuggestionStatus(id, status);
  if (!suggestion) return NextResponse.json({ error: "Suggestion introuvable." }, { status: 404 });
  return NextResponse.json({ suggestion });
}
