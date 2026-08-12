import { NextResponse } from "next/server";
import { getSession, isStaff } from "@/lib/auth";
import { listAbsences, createAbsence } from "@/lib/absences";

export async function GET() {
  const session = await getSession();
  if (!isStaff(session)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const absences = await listAbsences();
  return NextResponse.json({ absences });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!isStaff(session) || !session) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const body = await request.json();
  if (!body?.startDate || !body?.endDate) {
    return NextResponse.json({ error: "Dates manquantes" }, { status: 400 });
  }
  if (body.startDate > body.endDate) {
    return NextResponse.json({ error: "La date de fin doit être après la date de début" }, { status: 400 });
  }

  const absence = await createAbsence({
    memberId: session.discordId,
    memberName: session.username,
    memberAvatarUrl: session.avatarUrl,
    startDate: body.startDate,
    endDate: body.endDate,
    reason: body.reason || "",
  });
  if (!absence) {
    return NextResponse.json({ error: "Absences non configurées (base Redis manquante)" }, { status: 503 });
  }
  return NextResponse.json({ absence });
}
