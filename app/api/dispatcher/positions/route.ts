import { NextResponse } from "next/server";
import { isAmr, isDispatcher, isLeo, isStaff } from "@/lib/auth";
import { getActorSession } from "@/lib/mdtAuth";
import { getPatrolUnits } from "@/lib/patrolUnits";
import { getPositionsSnapshot } from "@/lib/dispatchPositions";
import { encodePostal } from "@/lib/postalGrid";
import { getRedis } from "@/lib/redis";

export async function GET() {
  const session = await getActorSession();
  // Carte (AVL) visible par tout le terminal : dispatch, staff et agents.
  if (!(isDispatcher(session) || isStaff(session) || isLeo(session) || isAmr(session))) {
    return NextResponse.json({ error: "Réservé au terminal MDT." }, { status: 403 });
  }
  if (!getRedis()) {
    return NextResponse.json({ error: "Base indisponible (Redis manquant)" }, { status: 503 });
  }

  const [snapshot, units] = await Promise.all([getPositionsSnapshot(), getPatrolUnits()]);
  if (!snapshot) {
    // Redis configuré mais aucune donnée poussée pour l'instant (clk-dispatch pas encore
    // démarré côté serveur de jeu) — ce n'est pas une erreur, juste un flux vide.
    return NextResponse.json({ generatedAt: null, players: [] });
  }

  const byDiscordId = new Map(units.flatMap((u) => u.members.map((m) => [m, u] as const)));

  const players = snapshot.players.map((p) => {
    const unit = byDiscordId.get(p.discordId) ?? null;
    const hasPosition = !(p.x === 0 && p.y === 0 && p.z === 0);
    return {
      ...p,
      unitId: unit?.id ?? null,
      callsign: unit?.callsign ?? null,
      department: unit?.department ?? null,
      postal: hasPosition ? encodePostal(p.x, p.y) : null,
    };
  });

  return NextResponse.json({ generatedAt: snapshot.generatedAt, players });
}
