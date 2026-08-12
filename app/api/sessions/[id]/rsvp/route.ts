import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getRsvps, setRsvp, removeRsvp, type SessionRole, type SessionDepartment } from "@/lib/sessionRsvp";

const VALID_ROLES: SessionRole[] = ["LEO", "Pompier", "Civil"];
const VALID_DEPARTMENTS: SessionDepartment[] = ["LAPD", "LASD", "CHP"];

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const rsvps = await getRsvps(id);
  return NextResponse.json({ rsvps });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || !session.isMember) {
    return NextResponse.json({ error: "Connecte-toi avec Discord pour participer." }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();
  if (body?.status !== "present" && body?.status !== "absent") {
    return NextResponse.json({ error: "Statut invalide" }, { status: 400 });
  }
  if (body.status === "present" && !VALID_ROLES.includes(body.role)) {
    return NextResponse.json({ error: "Rôle requis (LEO, Pompier ou Civil)" }, { status: 400 });
  }
  if (body.status === "present" && body.role === "LEO" && !VALID_DEPARTMENTS.includes(body.department)) {
    return NextResponse.json({ error: "Département requis (LAPD, LASD ou CHP)" }, { status: 400 });
  }
  if (body.status === "present" && body.department === "CHP") {
    const chpRoleId = process.env.CHP_ROLE_ID;
    const hasChpRole = chpRoleId && session.roles.some((r) => r.id === chpRoleId);
    if (!hasChpRole) {
      return NextResponse.json({ error: "Le rôle California Highway Patrol est requis pour choisir CHP." }, { status: 403 });
    }
  }

  const rsvp = await setRsvp(id, {
    userId: session.discordId,
    userName: session.username,
    userAvatarUrl: session.avatarUrl,
    status: body.status,
    role: body.status === "present" ? body.role : null,
    department: body.status === "present" && body.role === "LEO" ? body.department : null,
  });
  if (!rsvp) {
    return NextResponse.json({ error: "Sessions RP non configurées (base Redis manquante)" }, { status: 503 });
  }
  return NextResponse.json({ rsvp });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Non connecté" }, { status: 403 });

  const { id } = await params;
  await removeRsvp(id, session.discordId);
  return NextResponse.json({ ok: true });
}
