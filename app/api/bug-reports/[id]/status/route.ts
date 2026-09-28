import { NextResponse } from "next/server";
import { getSession, isStaff } from "@/lib/auth";
import { setBugStatus, BUG_STATUSES, type BugStatus } from "@/lib/bugReports";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!isStaff(session)) return NextResponse.json({ error: "Réservé au staff." }, { status: 403 });

  const { id } = await params;
  const body = await request.json();
  const status = body?.status as BugStatus;
  if (!BUG_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Statut invalide." }, { status: 400 });
  }

  const report = await setBugStatus(id, status);
  if (!report) return NextResponse.json({ error: "Signalement introuvable." }, { status: 404 });
  return NextResponse.json({ report });
}
