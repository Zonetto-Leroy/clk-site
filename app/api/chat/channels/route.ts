import { NextResponse } from "next/server";
import { getSession, isStaff } from "@/lib/auth";
import { listChannels, createChannel } from "@/lib/chat";

export async function GET() {
  const session = await getSession();
  if (!isStaff(session)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const channels = await listChannels();
  return NextResponse.json({ channels });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!isStaff(session)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const body = await request.json();
  if (!body?.name) return NextResponse.json({ error: "Nom manquant" }, { status: 400 });

  const channel = await createChannel(body.name);
  if (!channel) {
    return NextResponse.json({ error: "Impossible de créer le salon" }, { status: 503 });
  }
  return NextResponse.json({ channel });
}
