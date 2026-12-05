import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { getSession, isStaff } from "@/lib/auth";
import { VEHICULES_DIR } from "@/lib/ressources/vehicules";

const FOLDERS = new Set(["images", "photos"]);
const TYPES: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp" };

/**
 * Images des véhicules (captures en jeu et photos réelles), servies uniquement au staff connecté :
 * les fichiers sont hors de public/ et ne sont jamais accessibles sans compte staff.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ dossier: string; fichier: string }> }) {
  if (!isStaff(await getSession())) {
    return NextResponse.json({ error: "Réservé au staff." }, { status: 403 });
  }

  const { dossier, fichier } = await params;
  // Nom de fichier simple uniquement : aucun chemin, aucun « .. ».
  const ext = fichier.match(/^[\w.\-]+\.(png|jpe?g|webp)$/i)?.[1]?.toLowerCase();
  if (!FOLDERS.has(dossier) || !ext || fichier.includes("..")) {
    return NextResponse.json({ error: "Image introuvable." }, { status: 404 });
  }

  try {
    const file = await fs.readFile(path.join(VEHICULES_DIR, dossier, fichier));
    return new NextResponse(new Uint8Array(file), {
      headers: {
        "Content-Type": TYPES[ext],
        "Cache-Control": "private, max-age=86400",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  } catch {
    return NextResponse.json({ error: "Image introuvable." }, { status: 404 });
  }
}
