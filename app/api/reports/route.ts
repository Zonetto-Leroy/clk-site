import { NextResponse } from "next/server";
import { getSession, isStaff } from "@/lib/auth";
import { listReports } from "@/lib/reports";

export async function GET() {
  const session = await getSession();
  if (!isStaff(session)) return NextResponse.json({ error: "Réservé au staff." }, { status: 403 });

  const reports = await listReports();
  return NextResponse.json({ reports });
}
