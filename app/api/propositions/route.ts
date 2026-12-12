import { NextResponse } from "next/server";
import { getSession, isStaff, isVerifiedMember, type Session } from "@/lib/auth";
import { getRedis } from "@/lib/redis";
import { createProposition, listPropositions, MAX_DESCRIPTION_LENGTH, MAX_TITLE_LENGTH } from "@/lib/propositions";

const MAX_PER_HOUR = 5;

async function allowedSession(): Promise<Session | null> {
  const session = await getSession();
  return isVerifiedMember(session) || isStaff(session) ? session : null;
}

/** Vrai si le membre a deja envoye MAX_PER_HOUR propositions dans l'heure (evite de remplir la base Notion). */
async function overLimit(discordId: string): Promise<boolean> {
  const redis = getRedis();
  if (!redis) return false;
  const key = `propositions:rate:${discordId}`;
  const count = await redis.incr(key);
  if (count === 1) await redis.expire(key, 3600);
  return count > MAX_PER_HOUR;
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
  if (await overLimit(session.discordId)) {
    return NextResponse.json({ error: `${MAX_PER_HOUR} propositions par heure maximum. Réessaie plus tard.` }, { status: 429 });
  }

  if (!(await createProposition(title, description))) {
    return NextResponse.json({ error: "Impossible d'enregistrer la proposition dans Notion." }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
