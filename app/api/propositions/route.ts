import { NextResponse } from "next/server";
import { getSession, isStaff, isVerifiedMember, type Session } from "@/lib/auth";
import { createProposition, listPropositions, MAX_DESCRIPTION_LENGTH, MAX_TITLE_LENGTH } from "@/lib/propositions";

async function allowedSession(): Promise<Session | null> {
  const session = await getSession();
  return isVerifiedMember(session) || isStaff(session) ? session : null;
}

export async function GET() {
  if (!(await allowedSession())) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const propositions = await listPropositions();
  if (!propositions) return NextResponse.json({ error: "Notion est indisponible." }, { status: 503 });
  return NextResponse.json({ propositions });
}

export async function POST(request: Request) {
  const session = await allowedSession();
  if (!session) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const body = await request.json().catch(() => null);
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const description = typeof body?.description === "string" ? body.description.trim() : "";
  if (!title || !description) {
    return NextResponse.json({ error: "Titre et description requis." }, { status: 400 });
  }
  if (title.length > MAX_TITLE_LENGTH || description.length > MAX_DESCRIPTION_LENGTH) {
    return NextResponse.json({ error: "Titre ou description trop long." }, { status: 400 });
  }

  if (!(await createProposition(title, description))) {
    return NextResponse.json({ error: "Impossible d'enregistrer la proposition dans Notion." }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
