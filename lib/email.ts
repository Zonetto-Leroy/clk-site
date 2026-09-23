import { Resend } from "resend";

let client: Resend | null = null;
function getResend(): Resend | null {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  if (!client) client = new Resend(key);
  return client;
}

const FROM = process.env.RESEND_FROM_EMAIL || "California Law Keepers <onboarding@resend.dev>";
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://clk-site.vercel.app";

/** Renvoie false si RESEND_API_KEY n'est pas configure (compte cree quand meme, juste pas d'email envoye). */
export async function sendVerificationEmail(to: string, token: string): Promise<boolean> {
  const resend = getResend();
  if (!resend) {
    console.error("[email] RESEND_API_KEY manquant — email de vérification non envoyé.");
    return false;
  }

  const verifyUrl = `${SITE_URL}/api/account/verify-email?token=${encodeURIComponent(token)}`;

  const { error } = await resend.emails.send({
    from: FROM,
    to,
    subject: "Vérifie ton adresse — California Law Keepers",
    html: `
      <div style="font-family:Arial,sans-serif;background:#0a1f44;padding:32px;color:#fff;">
        <div style="max-width:480px;margin:0 auto;text-align:center;">
          <h1 style="font-size:18px;letter-spacing:0.05em;text-transform:uppercase;margin-bottom:8px;">California Law Keepers</h1>
          <p style="color:rgba(255,255,255,0.7);font-size:14px;margin-bottom:28px;">
            Confirme ton adresse email pour activer la connexion par mot de passe sur l'application.
          </p>
          <a href="${verifyUrl}" style="display:inline-block;background:#d7263d;color:#fff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 28px;border-radius:999px;">
            Vérifier mon adresse
          </a>
          <p style="color:rgba(255,255,255,0.4);font-size:12px;margin-top:24px;">
            Ce lien expire dans 1 heure. Si tu n'es pas à l'origine de cette demande, ignore cet email.
          </p>
        </div>
      </div>
    `,
  });

  if (error) {
    console.error("[email] Échec d'envoi Resend :", error);
    return false;
  }
  return true;
}
