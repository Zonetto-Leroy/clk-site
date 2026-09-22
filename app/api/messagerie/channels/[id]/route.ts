import { NextResponse } from "next/server";
import { getSession, isStaff } from "@/lib/auth";
import { deleteChannel } from "@/lib/chat";

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!isStaff(session)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const { id } = await params;
  await deleteChannel(id, "members");
  return NextResponse.json({ ok: true });
}
