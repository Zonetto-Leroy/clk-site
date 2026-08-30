import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { postChannelMessage } from "@/lib/discord";

const MAX_FIELD_LENGTH = 1000;

function truncate(value: string): string {
  return value.length > MAX_FIELD_LENGTH ? `${value.slice(0, MAX_FIELD_LENGTH)}…` : value;
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
  }

  const channelId = process.env.CLK_MEMBERSHIP_CHANNEL_ID;
  if (!channelId) {
    return NextResponse.json({ error: "not_configured" }, { status: 500 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const { firstName, ageIRL, characterName, motivation, goal, howFound } = body as Record<
    string,
    string | undefined
  >;

  if (!ageIRL?.trim() || !characterName?.trim() || !motivation?.trim() || !goal?.trim() || !howFound?.trim()) {
    return NextResponse.json({ error: "missing_fields" }, { status: 400 });
  }

  const ageNumber = Number(ageIRL);
  if (!Number.isFinite(ageNumber) || ageNumber < 16) {
    return NextResponse.json({ error: "age_too_low" }, { status: 400 });
  }

  const posted = await postChannelMessage(
    channelId,
    [
      {
        title: "Nouvelle candidature — Membre CLK",
        color: 0xd7263d,
        author: { name: session.username, icon_url: session.avatarUrl ?? undefined },
        fields: [
          { name: "Candidat Discord", value: `<@${session.discordId}>`, inline: true },
          { name: "Prénom", value: firstName?.trim() ? truncate(firstName) : "Non précisé", inline: true },
          { name: "Âge IRL", value: truncate(ageIRL), inline: true },
          { name: "Nom du personnage", value: truncate(characterName), inline: true },
          { name: "Objectif (service à terme)", value: truncate(goal), inline: true },
          { name: "Comment il/elle a connu le serveur", value: truncate(howFound) },
          { name: "Motivation", value: truncate(motivation) },
        ],
        timestamp: new Date().toISOString(),
      },
    ],
    [
      { label: "Accepter", customId: `membre-clk-accept:${session.discordId}`, style: "success" },
      { label: "Refuser", customId: "membre-clk-refuse", style: "danger" },
    ]
  );

  if (!posted.ok) {
    return NextResponse.json({ error: "discord_error" }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
