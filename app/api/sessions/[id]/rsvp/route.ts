import { NextResponse } from "next/server";
import { getSession, isVerifiedMember } from "@/lib/auth";
import {
  getRsvps,
  setRsvp,
  removeRsvp,
  REGION_DEPARTMENTS,
  primaryDepartment,
  chpCap,
  type SessionRole,
  type SessionRegion,
  type SessionDepartment,
} from "@/lib/sessionRsvp";

const VALID_ROLES: SessionRole[] = [
  "LEO",
  "Pompier",
  "Civil",
  "Dispatch",
  "AMR",
  "Formateur",
  "Assistant",
  "Participant",
];
const VALID_REGIONS: SessionRegion[] = ["Nord", "Sud"];
const VALID_DEPARTMENTS: SessionDepartment[] = ["LAPD", "LASD", "CHP"];

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const rsvps = await getRsvps(id);
  return NextResponse.json({ rsvps });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Connecte-toi avec Discord pour participer." }, { status: 403 });
  }
  if (!isVerifiedMember(session)) {
    return NextResponse.json(
      { error: "Veuillez passer votre WL pour vous inscrire à la prochaine session." },
      { status: 403 }
    );
  }

  const { id } = await params;
  const body = await request.json();
  if (body?.status !== "present" && body?.status !== "absent") {
    return NextResponse.json({ error: "Statut invalide" }, { status: 400 });
  }
  if (body.status === "present" && !VALID_ROLES.includes(body.role)) {
    return NextResponse.json({ error: "Rôle requis (LEO, Pompier ou Civil)" }, { status: 400 });
  }
  // La région est fixée par l'organisateur à la création de la session (pas un choix du
  // participant) ; les sessions historiques sans région n'imposent aucune contrainte ici.
  const region: SessionRegion | null = VALID_REGIONS.includes(body.region) ? body.region : null;

  if (body.status === "present" && body.role === "Dispatch") {
    const dispatcherRoleId = process.env.DISPATCHER_ROLE_ID;
    const hasDispatcherRole = dispatcherRoleId && session.roles.some((r) => r.id === dispatcherRoleId);
    if (!hasDispatcherRole) {
      return NextResponse.json({ error: "Le rôle Dispatcher est requis pour choisir Dispatch." }, { status: 403 });
    }
  }

  if (body.status === "present" && body.role === "AMR") {
    const amrRoleId = process.env.AMR_ROLE_ID;
    const hasAmrRole = amrRoleId && session.roles.some((r) => r.id === amrRoleId);
    if (!hasAmrRole) {
      return NextResponse.json({ error: "Le rôle AMR est requis pour choisir AMR." }, { status: 403 });
    }
  }

  // Académie : Formateur requiert LEO Supervisor ou FTO ; Assistant élargit à tout LEO confirmé
  // (Supervisor/FTO inclus) mais exclut les Probationary LEO. Participant reste ouvert à tout
  // membre vérifié, comme Civil pour les sessions RP (déjà garanti par isVerifiedMember ci-dessus).
  if (body.status === "present" && (body.role === "Formateur" || body.role === "Assistant")) {
    const supervisorId = process.env.LEO_SUPERVISOR_ROLE_ID;
    const ftoId = process.env.FTO_ROLE_ID;
    const leoId = process.env.LEO_ROLE_ID;
    const hasSupervisorOrFto = session.roles.some((r) => r.id === supervisorId || r.id === ftoId);
    const hasConfirmedLeo = hasSupervisorOrFto || session.roles.some((r) => r.id === leoId);
    const authorized = body.role === "Formateur" ? hasSupervisorOrFto : hasConfirmedLeo;
    if (!authorized) {
      return NextResponse.json(
        {
          error:
            body.role === "Formateur"
              ? "Le rôle LEO Supervisor ou FTO est requis pour choisir Formateur."
              : "Le rôle LEO est requis pour choisir Assistant.",
        },
        { status: 403 }
      );
    }
  }

  if (body.status === "present" && body.role === "LEO") {
    const leoRoleId = process.env.LEO_ROLE_ID;
    const probationaryLeoRoleId = process.env.PROBATIONARY_LEO_ROLE_ID;
    const hasLeoRole = session.roles.some((r) => r.id === leoRoleId || r.id === probationaryLeoRoleId);
    if (!hasLeoRole) {
      return NextResponse.json({ error: "Le rôle Law Enforcement Officer est requis pour choisir LEO." }, { status: 403 });
    }
    if (!VALID_DEPARTMENTS.includes(body.department)) {
      return NextResponse.json({ error: "Département invalide" }, { status: 400 });
    }
    if (region && !REGION_DEPARTMENTS[region].includes(body.department)) {
      return NextResponse.json({ error: "Département invalide pour cette région" }, { status: 400 });
    }
    if (body.department === "CHP") {
      const chpRoleId = process.env.CHP_ROLE_ID;
      const hasChpRole = chpRoleId && session.roles.some((r) => r.id === chpRoleId);
      if (!hasChpRole) {
        return NextResponse.json({ error: "Le rôle California Highway Patrol est requis pour choisir CHP." }, { status: 403 });
      }

      if (region) {
        const others = (await getRsvps(id)).filter((r) => r.userId !== session.discordId);
        const primary = primaryDepartment(region);
        const primaryCount = others.filter((r) => r.role === "LEO" && r.department === primary).length;
        const chpCount = others.filter((r) => r.role === "LEO" && r.department === "CHP").length;
        const cap = chpCap(primaryCount);
        if (chpCount >= cap) {
          return NextResponse.json(
            { error: `Places CHP limitées (${cap} max pour ${primaryCount} ${primary} inscrits pour l'instant).` },
            { status: 409 }
          );
        }
      }
    }
  }

  const rsvp = await setRsvp(id, {
    userId: session.discordId,
    userName: session.displayName,
    userAvatarUrl: session.avatarUrl,
    status: body.status,
    role: body.status === "present" ? body.role : null,
    region: body.status === "present" && body.role === "LEO" ? region : null,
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
