import { NextResponse } from "next/server";
import { isAmr, isDispatcher, isLeo, isStaff } from "@/lib/auth";
import { getActorSession } from "@/lib/mdtAuth";
import { getPatrolUnits } from "@/lib/patrolUnits";
import { getAssignments, setAssignment, clearAssignment, type Assignment } from "@/lib/dispatchAssignments";
import { isValidPostalFormat } from "@/lib/postalGrid";

function canAccess(session: Awaited<ReturnType<typeof getActorSession>>): boolean {
  return isStaff(session) || isDispatcher(session);
}

/** Les agents (LEO, AMR) voient les appels et affectations sur leur terminal, sans pouvoir agir. */
function canRead(session: Awaited<ReturnType<typeof getActorSession>>): boolean {
  return canAccess(session) || isLeo(session) || isAmr(session);
}

export async function GET() {
  const session = await getActorSession();
  if (!canRead(session)) {
    return NextResponse.json({ error: "Réservé aux dispatchers." }, { status: 403 });
  }
  return NextResponse.json({ assignments: await getAssignments() });
}

export async function POST(request: Request) {
  const session = await getActorSession();
  if (!canAccess(session)) {
    return NextResponse.json({ error: "Réservé aux dispatchers." }, { status: 403 });
  }

  const body = await request.json();
  const postal = typeof body?.postal === "string" ? body.postal.trim().toUpperCase() : "";
  if (!isValidPostalFormat(postal)) {
    return NextResponse.json({ error: "Postal invalide." }, { status: 400 });
  }

  const unitId = typeof body?.unitId === "string" ? body.unitId : "";
  const unit = (await getPatrolUnits()).find((u) => u.id === unitId);
  if (!unit) {
    return NextResponse.json({ error: "Unité introuvable." }, { status: 404 });
  }

  const assignment: Assignment = {
    unitId: unit.id,
    callsign: unit.callsign,
    postal,
    dispatcherDiscordId: session!.discordId,
    dispatcherName: session!.displayName,
    assignedAt: new Date().toISOString(),
    status: unit.status,
  };

  const saved = await setAssignment(assignment);
  if (!saved) {
    return NextResponse.json({ error: "Base indisponible (Redis manquant)" }, { status: 503 });
  }
  return NextResponse.json({ assignment: saved });
}

export async function DELETE(request: Request) {
  const session = await getActorSession();
  if (!canAccess(session)) {
    return NextResponse.json({ error: "Réservé aux dispatchers." }, { status: 403 });
  }

  const unitId = new URL(request.url).searchParams.get("unitId");
  if (!unitId) {
    return NextResponse.json({ error: "unitId requis." }, { status: 400 });
  }
  await clearAssignment(unitId);
  return NextResponse.json({ ok: true });
}
