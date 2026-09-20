import { NextResponse } from "next/server";
import { fetchGuildStats } from "@/lib/discord";

export const revalidate = 300;

/**
 * Endpoint public (sans authentification) : statistiques du serveur Discord (nombre de
 * membres...). Meme principe que /api/roster/staff et /api/gallery — consomme par le
 * menu pause FiveM (clk-pausemenu), qui n'embarque pas le token du bot.
 */
export async function GET() {
  const stats = await fetchGuildStats();

  return NextResponse.json(
    { memberCount: stats?.memberCount ?? null, onlineCount: stats?.onlineCount ?? null },
    { headers: corsHeaders() }
  );
}

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "public, max-age=300",
  };
}
