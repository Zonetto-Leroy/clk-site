import { NextResponse } from "next/server";
import { getSession, isVerifiedMember } from "@/lib/auth";
import { getChannel, getMessages, postMessage } from "@/lib/chat";
import { resolveChannelAccess } from "@/lib/messagerieAccess";

export async function GET(request: Request) {
  const session = await getSession();
  if (!isVerifiedMember(session)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const channelId = searchParams.get("channelId");
  if (!channelId) return NextResponse.json({ error: "channelId manquant" }, { status: 400 });

  const channel = await getChannel(channelId, "members");
  if (!channel) return NextResponse.json({ error: "Salon introuvable" }, { status: 404 });
  const access = await resolveChannelAccess(
    channel,
    session!.roles.map((r) => r.id)
  );
  if (!access.canView) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const messages = await getMessages(channelId, "members");
  return NextResponse.json({ messages });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!isVerifiedMember(session) || !session) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const body = await request.json();
  if (!body?.channelId || (!body?.content && !body?.attachment)) {
    return NextResponse.json({ error: "channelId, content ou attachment manquant" }, { status: 400 });
  }

  const channel = await getChannel(body.channelId, "members");
  if (!channel) return NextResponse.json({ error: "Salon introuvable" }, { status: 404 });
  const access = await resolveChannelAccess(
    channel,
    session.roles.map((r) => r.id)
  );
  if (!access.canSend) return NextResponse.json({ error: "Lecture seule pour ton rôle sur ce salon" }, { status: 403 });

  const message = await postMessage({
    channelId: body.channelId,
    namespace: "members",
    authorId: session.discordId,
    authorName: session.displayName,
    authorAvatarUrl: session.avatarUrl,
    authorRoleName: session.topRole?.name ?? null,
    authorRoleColor: session.topRole?.color ?? null,
    content: body.content || "",
    attachment: body.attachment ?? null,
  });
  if (!message) {
    return NextResponse.json({ error: "Message vide ou messagerie non configurée" }, { status: 503 });
  }
  return NextResponse.json({ message });
}
