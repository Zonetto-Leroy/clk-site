import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "clk_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7; // 7 jours

function getSecretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET manquant dans .env.local");
  }
  return new TextEncoder().encode(secret);
}

export type SessionRole = {
  id: string;
  name: string;
  color: string; // hex, ex: "#d7263d"
  position: number;
};

export type Session = {
  discordId: string;
  username: string;
  /** Pseudo à afficher : surnom du serveur CLK (ex: "GDP | Nicholas Darden"), sinon pseudo global Discord. */
  displayName: string;
  avatarUrl: string | null;
  isMember: boolean; // fait partie du serveur CLK ou non
  roles: SessionRole[]; // rôles CLK, du plus haut au plus bas
  topRole: SessionRole | null; // "grade" affiché = rôle le plus haut
};

/** Crée le JWT signé à stocker dans le cookie de session. */
export async function createSessionToken(session: Session): Promise<string> {
  return new SignJWT({ ...session })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getSecretKey());
}

/** Lit et vérifie la session courante depuis le cookie (Server Components / Route Handlers). */
export async function getSession(): Promise<Session | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload as unknown as Session;
  } catch {
    return null; // token invalide / expiré
  }
}

/** Un membre du rôle staff configuré (EQUIPE CLK) a accès à l'espace Staff du site. */
export function isStaff(session: Session | null): boolean {
  const staffRoleId = process.env.STAFF_ROLE_ID;
  if (!session || !staffRoleId) return false;
  return session.roles.some((role) => role.id === staffRoleId);
}

/** Un membre ayant passé sa WL (rôle configuré) peut s'inscrire aux sessions RP. */
export function isVerifiedMember(session: Session | null): boolean {
  const memberRoleId = process.env.MEMBER_ROLE_ID;
  if (!session || !memberRoleId) return false;
  return session.roles.some((role) => role.id === memberRoleId);
}

const LEO_ROLE_ENV_VARS = ["LEO_SUPERVISOR_ROLE_ID", "FTO_ROLE_ID", "LEO_ROLE_ID", "PROBATIONARY_LEO_ROLE_ID"];
const DISPATCH_ROLE_ENV_VARS = ["DISPATCH_MANAGER_ROLE_ID", "DISPATCHER_ROLE_ID", "TRIAL_DISPATCHER_ROLE_ID"];

function hasAnyRole(session: Session | null, envVars: string[]): boolean {
  if (!session) return false;
  const ids = envVars.map((v) => process.env[v]).filter((id): id is string => Boolean(id));
  return ids.some((id) => session.roles.some((role) => role.id === id));
}

/** Un grade LEO (Probationary -> Supervisor), LAPD/LASD/CHP confondus (même échelle, voir lib/discord.ts). */
export function isLeo(session: Session | null): boolean {
  return hasAnyRole(session, LEO_ROLE_ENV_VARS);
}

/** Dispatcher (Trial -> Manager) : seul profil avec les pleins droits sur le tableau de patrouille. */
export function isDispatcher(session: Session | null): boolean {
  return hasAnyRole(session, DISPATCH_ROLE_ENV_VARS);
}

/** Ambulancier AMR (rôle AMR_ROLE_ID) : agent de terrain au même titre qu'un LEO sur le terminal. */
export function isAmr(session: Session | null): boolean {
  return hasAnyRole(session, ["AMR_ROLE_ID"]);
}

export type Department = "DISPATCH" | "LEO";

/** Services que ce membre peut choisir dans l'appli — déduits de ses vrais rôles Discord,
 * jamais d'un choix libre (voir /api/auth/me et le sélecteur de service côté appli). */
export function getEligibleDepartments(session: Session | null): Department[] {
  const departments: Department[] = [];
  if (isDispatcher(session)) departments.push("DISPATCH");
  if (isLeo(session)) departments.push("LEO");
  return departments;
}

/**
 * Reprend la règle de modération de Discord lui-même : un membre du staff ne peut agir
 * (changer un statut, supprimer) que sur du contenu dont l'auteur a un rôle strictement
 * plus bas que le sien dans la hiérarchie du serveur — jamais un rôle égal ou supérieur.
 * `targetTopRolePosition` vaut null si l'auteur n'a plus de rôle identifiable (parti du
 * serveur, contenu ancien...) : dans ce cas l'action reste autorisée.
 */
export function canModerate(session: Session | null, targetTopRolePosition: number | null): boolean {
  if (!isStaff(session)) return false;
  if (targetTopRolePosition == null) return true;
  return (session!.topRole?.position ?? -1) > targetTopRolePosition;
}

export { SESSION_DURATION_SECONDS };
