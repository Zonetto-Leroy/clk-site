import { NextRequest, NextResponse } from "next/server";
import { consumeVerifyToken } from "@/lib/accounts";

function page(title: string, message: string) {
  return new NextResponse(
    `<!doctype html><html lang="fr"><head><meta charset="UTF-8" /><title>California Law Keepers</title>
    <style>
      * { margin:0; padding:0; box-sizing:border-box; }
      html,body { height:100%; background:#0a1f44; color:#fff; font-family:"Segoe UI",Arial,sans-serif; }
      body { display:flex; align-items:center; justify-content:center; text-align:center; }
      .card { padding:40px; max-width:420px; }
      h1 { font-size:1.2rem; font-weight:700; }
      p { margin-top:10px; color:rgba(255,255,255,0.7); font-size:0.9rem; }
    </style></head>
    <body><div class="card"><h1>${title}</h1><p>${message}</p></div></body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" } }
  );
}

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  if (!token) return page("Lien invalide", "Ce lien de vérification est incomplet.");

  const account = await consumeVerifyToken(token);
  if (!account) {
    return page("Lien expiré", "Ce lien de vérification a expiré ou a déjà été utilisé. Relance l'envoi depuis l'application.");
  }

  return page("Adresse vérifiée ✓", "Tu peux maintenant te connecter par email et mot de passe dans l'application California Law Keepers.");
}
