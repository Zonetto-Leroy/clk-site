import { NextResponse } from "next/server";
import { getSession, isStaff, isVerifiedMember } from "@/lib/auth";
import { listArticles, upsertArticle } from "@/lib/documentation";

export async function GET() {
  const session = await getSession();
  if (!isVerifiedMember(session)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const articles = await listArticles();
  return NextResponse.json({ articles });
}

/** Création/édition réservée au staff — la doc est un contenu de référence, pas une discussion ouverte. */
export async function POST(request: Request) {
  const session = await getSession();
  if (!isStaff(session)) return NextResponse.json({ error: "Réservé au staff." }, { status: 403 });

  const body = await request.json();
  if (!body?.title) return NextResponse.json({ error: "Titre requis." }, { status: 400 });

  const article = await upsertArticle({
    id: body.id,
    title: body.title,
    content: body.content || "",
    category: body.category || "Général",
    attachment: body.attachment ?? null,
    updatedBy: session!.displayName,
  });
  if (!article) return NextResponse.json({ error: "Impossible d'enregistrer l'article." }, { status: 503 });
  return NextResponse.json({ article });
}
