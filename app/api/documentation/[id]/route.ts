import { NextResponse } from "next/server";
import { getSession, isStaff } from "@/lib/auth";
import { deleteArticle } from "@/lib/documentation";

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!isStaff(session)) return NextResponse.json({ error: "Réservé au staff." }, { status: 403 });

  const { id } = await params;
  await deleteArticle(id);
  return NextResponse.json({ ok: true });
}
