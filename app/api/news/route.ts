import { NextResponse } from "next/server";
import { getSession, isStaff, isVerifiedMember } from "@/lib/auth";
import { listNews, createNews } from "@/lib/news";

export async function GET() {
  const session = await getSession();
  if (!isVerifiedMember(session)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const news = await listNews();
  return NextResponse.json({ news });
}

/** Publication réservée au staff — contenu de référence, pas une discussion ouverte. */
export async function POST(request: Request) {
  const session = await getSession();
  if (!isStaff(session)) return NextResponse.json({ error: "Réservé au staff." }, { status: 403 });

  const body = await request.json();
  if (!body?.title || !body?.content) {
    return NextResponse.json({ error: "Titre et contenu requis." }, { status: 400 });
  }

  const post = await createNews({
    title: body.title,
    content: body.content,
    category: body.category || "annonce",
    authorName: session!.displayName,
  });
  if (!post) return NextResponse.json({ error: "Impossible de publier." }, { status: 503 });
  return NextResponse.json({ post });
}
