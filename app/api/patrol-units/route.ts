import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { getSession, isStaff } from "@/lib/auth";
import {
  getPatrolUnits,
  setPatrolUnit,
  removePatrolUnit,
  PATROL_DEPARTMENTS,
  PATROL_STATUSES,
  type PatrolDepartment,
  type PatrolStatus,
} from "@/lib/patrolUnits";

/** Gestion du tableau de patrouille réservée aux agents LEO (LAPD/LASD/CHP) et au staff. */
function canEditPatrolUnits(session: Awaited<ReturnType<typeof getSession>>): boolean {
  if (!session) return false;
  if (isStaff(session)) return true;
  const leoRoleId = process.env.LEO_ROLE_ID;
  const probationaryLeoRoleId = process.env.PROBATIONARY_LEO_ROLE_ID;
  return session.roles.some((r) => r.id === leoRoleId || r.id === probationaryLeoRoleId);
}

export async function GET() {
  const units = await getPatrolUnits();
  return NextResponse.json({ units });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!canEditPatrolUnits(session)) {
    return NextResponse.json({ error: "Réservé aux agents LEO et au staff." }, { status: 403 });
  }

  const body = await request.json();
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

  const id = typeof body?.id === "string" && body.id ? body.id : randomUUID();
  const members = Array.isArray(body?.members) ? body.members.filter((m: unknown) => typeof m === "string") : [];
  const unit = await setPatrolUnit({
    id,
    callsign,
    department,
    members,
    sector: typeof body?.sector === "string" ? body.sector.trim() : "",
    status,
    updatedAt: new Date().toISOString(),
    updatedBy: session!.displayName,
  });

  if (!unit) {
    return NextResponse.json({ error: "Base indisponible (Redis manquant)" }, { status: 503 });
  }
  return NextResponse.json({ unit });
}

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!canEditPatrolUnits(session)) {
    return NextResponse.json({ error: "Réservé aux agents LEO et au staff." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id requis." }, { status: 400 });
  }

  await removePatrolUnit(id);
  return NextResponse.json({ ok: true });
}
