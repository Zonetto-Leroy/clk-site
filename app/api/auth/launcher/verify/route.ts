import { NextRequest, NextResponse } from "next/server";
import { isGameServer, readTicket, refuse } from "@/lib/launcher";

/** Appelé par clk-securite sur le serveur de jeu. Corps : { ticket, server }. 401 = invalide, expiré ou autre serveur. */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (typeof body?.ticket !== "string" || !isGameServer(body.server)) return refuse(401, "Ticket invalide.");
  const ticket = await readTicket(body.ticket, body.server);
  if (!ticket) return refuse(401, "Ticket invalide ou expiré.");
  return NextResponse.json({ discord: ticket.sub, jti: ticket.jti, exp: ticket.exp });
}
