import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { getSession, isVerifiedMember } from "@/lib/auth";

const MAX_SIZE_BYTES = 4 * 1024 * 1024; // limite de payload des fonctions Vercel

export async function POST(request: Request) {
  const session = await getSession();
  if (!isVerifiedMember(session)) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json({ error: "Stockage média non configuré" }, { status: 503 });
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Fichier manquant" }, { status: 400 });
  }
  if (file.size > MAX_SIZE_BYTES) {
    return NextResponse.json({ error: "Fichier trop volumineux (max 4 Mo)" }, { status: 400 });
  }

  const blob = await put(`messagerie/${crypto.randomUUID()}-${file.name}`, file, {
    access: "public",
    addRandomSuffix: false,
  });

  return NextResponse.json({
    url: blob.url,
    contentType: file.type || "application/octet-stream",
    name: file.name,
  });
}
