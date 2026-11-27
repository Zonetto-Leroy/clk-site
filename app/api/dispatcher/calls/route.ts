import { NextResponse } from "next/server";
import { isAmr, isDispatcher, isLeo, isStaff } from "@/lib/auth";
import { getActorSession } from "@/lib/mdtAuth";
import { getCalls, relayCall, closeCall } from "@/lib/dispatchCalls";
import { getPatrolUnits } from "@/lib/patrolUnits";
import { setAssignment } from "@/lib/dispatchAssignments";
import { encodePostal } from "@/lib/postalGrid";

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
  return NextResponse.json({ calls: await getCalls() });
}

export async function PATCH(request: Request) {
  const session = await getActorSession();
  if (!canAccess(session)) {
    return NextResponse.json({ error: "Réservé aux dispatchers." }, { status: 403 });
  }

  const body = await request.json();
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) {
    return NextResponse.json({ error: "id requis." }, { status: 400 });
  }

  if (body?.action === "close") {
    const call = await closeCall(id, session!.displayName);
    if (!call) return NextResponse.json({ error: "Appel introuvable ou base indisponible." }, { status: 404 });
    return NextResponse.json({ call });
  }

  if (body?.action === "relay") {
    const unitId = typeof body?.unitId === "string" ? body.unitId : null;

    const call = await relayCall(id, { unitId, dispatcherName: session!.displayName });
    if (!call) return NextResponse.json({ error: "Appel introuvable ou base indisponible." }, { status: 404 });

    if (unitId) {
      const unit = (await getPatrolUnits()).find((u) => u.id === unitId);
      if (unit) {
        await setAssignment({
          unitId: unit.id,
          callsign: unit.callsign,
          postal: encodePostal(call.x, call.y),
          dispatcherDiscordId: session!.discordId,
          dispatcherName: session!.displayName,
          assignedAt: new Date().toISOString(),
          status: unit.status,
        });
      }
    }

    return NextResponse.json({ call });
  }

  return NextResponse.json({ error: "action invalide (relay|close attendu)." }, { status: 400 });
}
