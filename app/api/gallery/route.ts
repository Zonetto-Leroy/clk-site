import { NextResponse } from "next/server";
import { fetchGalleryImages } from "@/lib/discord";

export const revalidate = 300;

/**
 * Endpoint public (sans authentification) : les images de #galerie, memes donnees que
 * /galerie. Consomme par l'ecran de chargement FiveM (qui ne peut pas embarquer le
 * token du bot) pour construire son mur de photos — meme principe que /api/roster/staff.
 */
export async function GET() {
  const galleryChannelId = process.env.GALLERY_CHANNEL_ID;
  const images = galleryChannelId ? await fetchGalleryImages(galleryChannelId) : [];

  return NextResponse.json({ images }, { headers: corsHeaders() });
}

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "public, max-age=300",
  };
}
