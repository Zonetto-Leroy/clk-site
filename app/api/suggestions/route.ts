import { NextResponse } from "next/server";
import { getSession, isVerifiedMember } from "@/lib/auth";
import { listSuggestions, createSuggestion } from "@/lib/suggestions";

export async function GET() {
  const session = await getSession();
  if (!isVerifiedMember(session)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const suggestions = await listSuggestions();
  return NextResponse.json({ suggestions });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!isVerifiedMember(session) || !session) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const body = await request.json();
  if (!body?.title || !body?.description) {
    return NextResponse.json({ error: "Titre et description requis." }, { status: 400 });
  }

  const suggestion = await createSuggestion({
    title: body.title,
    description: body.description,
    category: body.category || "Général",
    authorId: session.discordId,
    authorName: session.displayName,
    authorAvatarUrl: session.avatarUrl,
  });
  if (!suggestion) return NextResponse.json({ error: "Impossible de créer la suggestion." }, { status: 503 });
  return NextResponse.json({ suggestion });
}
