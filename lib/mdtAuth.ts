import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { getSession, isAmr, isDispatcher, isLeo, isStaff, type Session } from "./auth";
import { getMdtAccount } from "./mdtAccounts";

/**
 * Session du terminal MDT (/patrouilles), distincte de la session du site : on s'y connecte
 * avec identifiant + mot de passe (/dispatch-account sur Discord), même déjà connecté au site.
 * Durée d'une prise de service. Le niveau d'accès est calculé à la connexion à partir des
 * rôles Discord du moment.
 */
export const MDT_COOKIE_NAME = "clk_mdt";
export const MDT_SESSION_SECONDS = 12 * 60 * 60;

/** full = dispatch et staff (tout le terminal) ; unit = agents LEO/AMR (statut de leur unité). */
export type MdtAccess = "full" | "unit";

export type MdtSession = Session & {
  matricule: string;
  access: MdtAccess;
  /** passwordUpdatedAt du compte au moment de la connexion : s'il change (réinitialisation),
   * la session n'est plus valable. Comparaison d'égalité, insensible aux décalages d'horloge. */
  passwordStamp: string;
};

function getSecretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET manquant dans .env.local");
  return new TextEncoder().encode(secret);
}

export function computeMdtAccess(session: Session): MdtAccess | null {
  if (isDispatcher(session) || isStaff(session)) return "full";
  if (isLeo(session) || isAmr(session)) return "unit";
  return null;
}

export async function createMdtToken(session: MdtSession): Promise<string> {
  return new SignJWT({ ...session, kind: "mdt" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MDT_SESSION_SECONDS}s`)
    .sign(getSecretKey());
}

export async function getMdtSession(): Promise<MdtSession | null> {
  const token = (await cookies()).get(MDT_COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (payload.kind !== "mdt" || typeof payload.matricule !== "string") return null;
    return payload as unknown as MdtSession;
  } catch {
    return null; // jeton invalide ou expiré
  }
}

/**
 * Le compte existe-t-il toujours, avec le même mot de passe qu'à la connexion ? Une lecture
 * Redis : à faire au chargement du terminal, pas dans les API sondées toutes les 3 s (quota
 * Upstash, voir l'incident du 2026-10-30 dans app/patrouilles/MdtTerminal.tsx).
 */
export async function isMdtSessionCurrent(session: MdtSession): Promise<boolean> {
  const account = await getMdtAccount(session.matricule);
  return Boolean(account && account.discordId === session.discordId && account.passwordUpdatedAt === session.passwordStamp);
}

/**
 * Session utilisée par les API du tableau de patrouille et du dispatch : celle du terminal
 * si elle existe, sinon celle du site (l'appli CLK Desktop s'en sert).
 */
export async function getActorSession(): Promise<Session | null> {
  return (await getMdtSession()) ?? (await getSession());
}
