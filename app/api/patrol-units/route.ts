import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { isStaff, isDispatcher } from "@/lib/auth";
import { getActorSession } from "@/lib/mdtAuth";
import { fetchLeoRoster } from "@/lib/discord";
import {
  getPatrolUnits,
  setPatrolUnit,
  removePatrolUnit,
  PATROL_DEPARTMENTS,
  PATROL_STATUSES,
  type PatrolDepartment,
  type PatrolStatus,
} from "@/lib/patrolUnits";

/** Gestion complète (créer/renommer/réaffecter/supprimer) réservée au staff et aux dispatchers. */
function canFullyEditPatrolUnits(session: Awaited<ReturnType<typeof getActorSession>>): boolean {
  return isStaff(session) || isDispatcher(session);
}

/** Un LEO (LAPD/LASD/CHP) peut mettre à jour le statut/secteur de SA PROPRE unité, mais pas
 * en créer, la renommer ou en changer les membres — seuls staff/dispatch gèrent le tableau. */
function canUpdateOwnUnit(session: Awaited<ReturnType<typeof getActorSession>>, unit: { members: string[] } | null): boolean {
  return Boolean(session && unit && unit.members.includes(session.discordId));
}

export async function GET() {
  // Plus de tableau public : terminal MDT, ou session du site (appli CLK Desktop).
  if (!(await getActorSession())) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }
  const [units, roster] = await Promise.all([getPatrolUnits(), fetchLeoRoster()]);
  const rosterById = new Map(roster.map((m) => [m.id, m]));

  // Resolution serveur des membres (IDs Discord -> nom/avatar) : evite de dupliquer la
  // logique de resolution du roster LEO (terminal MDT, cote site) dans l'appli desktop.
  const enriched = units.map((unit) => ({
    ...unit,
    resolvedMembers: unit.members.map((id) => {
      const member = rosterById.get(id);
      return { id, displayName: member?.displayName || id, avatarUrl: member?.avatarUrl || null };
    }),
  }));

  return NextResponse.json({ units: enriched, roster });
}

export async function POST(request: Request) {
  const session = await getActorSession();
  const body = await request.json();
  const existing = typeof body?.id === "string" && body.id ? (await getPatrolUnits()).find((u) => u.id === body.id) ?? null : null;

  if (!canFullyEditPatrolUnits(session)) {
    // Pas dispatch/staff : au mieux, mise à jour du statut/secteur de sa propre unité.
    if (!existing || !canUpdateOwnUnit(session, existing)) {
      return NextResponse.json({ error: "Réservé au staff, aux dispatchers, ou aux membres de l'unité." }, { status: 403 });
    }

    const status = body?.status as PatrolStatus;
    const unit = await setPatrolUnit({
      ...existing,
      status: PATROL_STATUSES.includes(status) ? status : existing.status,
      sector: typeof body?.sector === "string" ? body.sector.trim() : existing.sector,
      note: typeof body?.note === "string" ? body.note.slice(0, 500) : existing.note,
      noteUpdatedAt: typeof body?.note === "string" ? new Date().toISOString() : existing.noteUpdatedAt,
      noteUpdatedBy: typeof body?.note === "string" ? session!.displayName : existing.noteUpdatedBy,
      updatedAt: new Date().toISOString(),
      updatedBy: session!.displayName,
    });
    if (!unit) return NextResponse.json({ error: "Base indisponible (Redis manquant)" }, { status: 503 });
    return NextResponse.json({ unit });
  }

  const callsign = typeof body?.callsign === "string" ? body.callsign.trim() : "";
  const department = body?.department as PatrolDepartment;
  const status = (body?.status as PatrolStatus) || "service";

  if (!callsign) {
    return NextResponse.json({ error: "Indicatif requis." }, { status: 400 });
  }
  if (!PATROL_DEPARTMENTS.includes(department)) {
    return NextResponse.json({ error: "Département invalide." }, { status: 400 });
  }
  if (!PATROL_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Statut invalide." }, { status: 400 });
  }

  const id = existing?.id || (typeof body?.id === "string" && body.id ? body.id : randomUUID());
  const members = Array.isArray(body?.members) ? body.members.filter((m: unknown) => typeof m === "string") : [];
  const unit = await setPatrolUnit({
    id,
    callsign,
    department,
    members,
    sector: typeof body?.sector === "string" ? body.sector.trim() : "",
    status,
    note: typeof body?.note === "string" ? body.note.slice(0, 500) : existing?.note,
    noteUpdatedAt: typeof body?.note === "string" ? new Date().toISOString() : existing?.noteUpdatedAt,
    noteUpdatedBy: typeof body?.note === "string" ? session!.displayName : existing?.noteUpdatedBy,
    updatedAt: new Date().toISOString(),
    updatedBy: session!.displayName,
  });

  if (!unit) {
    return NextResponse.json({ error: "Base indisponible (Redis manquant)" }, { status: 503 });
  }
  return NextResponse.json({ unit });
}

export async function DELETE(request: Request) {
  const session = await getActorSession();
  if (!canFullyEditPatrolUnits(session)) {
    return NextResponse.json({ error: "Réservé au staff et aux dispatchers." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id requis." }, { status: 400 });
  }

  await removePatrolUnit(id);
  return NextResponse.json({ ok: true });
}
