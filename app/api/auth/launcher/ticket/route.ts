import { NextRequest, NextResponse } from "next/server";
import { isGameServer, readSession, refuse, requireWhitelisted, signTicket } from "@/lib/launcher";

/**
 * Juste avant d'ouvrir FiveM. Corps : { token, server }. La WL est revérifiée, puis le launcher remet le
 * ticket au serveur de jeu, qui le fait contrôler par /verify. 401 = à reconnecter, 403 = pas WL.
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (typeof body?.token !== "string" || !isGameServer(body.server)) return refuse(400, "Demande invalide.");
  try {
    const id = await readSession(body.token);
    if (!id) return refuse(401, "Connexion expirée, reconnecte-toi avec Discord.");
    const member = await requireWhitelisted(id);
    if (member instanceof NextResponse) return member;
    return NextResponse.json({ ticket: await signTicket(id, body.server) });
  } catch (err) {
    console.error("[auth/launcher/ticket] échec :", err);
    return refuse(502, "Discord ne répond pas. Réessaie dans un instant.");
  }
}
