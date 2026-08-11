import { NextResponse } from "next/server";
import { getSession, isStaff } from "@/lib/auth";
import { getResources, sendResourceCommand, type ResourceAction } from "@/lib/txadmin";

const VALID_ACTIONS: ResourceAction[] = ["start_res", "restart_res", "stop_res", "ensure_res"];

export async function GET() {
  const session = await getSession();
  if (!isStaff(session)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const groups = await getResources();
  if (groups === null) {
    return NextResponse.json({ error: "Liste des ressources indisponible" }, { status: 502 });
  }
  return NextResponse.json({ groups });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!isStaff(session)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const body = await request.json();
  if (!VALID_ACTIONS.includes(body?.action) || typeof body?.resource !== "string") {
    return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  }

  const result = await sendResourceCommand(body.action, body.resource);
  return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}
