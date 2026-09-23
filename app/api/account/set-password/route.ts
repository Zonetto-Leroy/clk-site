import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { setPassword } from "@/lib/accounts";
import { sendVerificationEmail } from "@/lib/email";

/** Definit/remplace l'email + mot de passe du compte deja connecte via Discord — envoie
 * un email de verification. Il faut deja etre connecte (session Discord valide) : ce
 * n'est pas une inscription independante, juste un second moyen de se reconnecter. */
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Connecte-toi avec Discord d'abord." }, { status: 403 });

  const body = await request.json();
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!email || !email.includes("@")) {
    return NextResponse.json({ error: "Email invalide." }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: "Le mot de passe doit faire au moins 8 caractères." }, { status: 400 });
  }

  const result = await setPassword(session.discordId, email, password);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 409 });
  }

  const emailSent = await sendVerificationEmail(result.account.email, result.verifyToken);
  return NextResponse.json({ ok: true, emailSent });
}
