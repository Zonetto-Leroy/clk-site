import { scrypt, timingSafeEqual } from "crypto";
import { getRedis } from "./redis";

/**
 * Identifiants du terminal MDT (/patrouilles) : créés par le bot Discord avec
 * /dispatch-account (CLK-Guardian, src/services/dispatchAccounts.js), dans le même Redis.
 * Même format de clés et de hachage des deux côtés : à garder synchronisés.
 *
 *   mdt:account:<MATRICULE>   -> MdtAccount
 */
const ACCOUNT_PREFIX = "mdt:account:";
const FAILURES_PREFIX = "mdt:login:fail:";
const MAX_FAILURES = 5;
const LOCK_SECONDS = 15 * 60;
const DUMMY_HASH = "scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";

export type MdtProfile = "dispatch" | "staff" | "agent";

export type MdtAccount = {
  matricule: string;
  discordId: string;
  passwordHash: string; // "scrypt$N$r$p$<sel base64>$<empreinte base64>"
  profile: MdtProfile;
  createdAt: string;
  passwordUpdatedAt: string;
};

/** "d4821", "D 4821", "d-4821" -> "D-4821". */
export function normalizeMatricule(raw: string): string {
  const match = raw.trim().toUpperCase().match(/^([A-Z])\s*-?\s*(\d{4})$/);
  return match ? `${match[1]}-${match[2]}` : raw.trim().toUpperCase();
}

export async function getMdtAccount(matricule: string): Promise<MdtAccount | null> {
  const redis = getRedis();
  if (!redis) return null;
  return (await redis.get<MdtAccount>(`${ACCOUNT_PREFIX}${matricule}`)) || null;
}

function scryptAsync(password: string, salt: Buffer, keylen: number, options: { N: number; r: number; p: number }) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, keylen, { ...options, maxmem: 64 * 1024 * 1024 }, (err, key) => (err ? reject(err) : resolve(key)));
  });
}

async function checkPassword(password: string, stored: string): Promise<boolean> {
  const [algo, n, r, p, saltB64, hashB64] = stored.split("$");
  if (algo !== "scrypt" || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, "base64");
  const actual = await scryptAsync(password, Buffer.from(saltB64, "base64"), expected.length, {
    N: Number(n),
    r: Number(r),
    p: Number(p),
  });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** Identifiant bloqué 15 min après 5 échecs (anti force brute). */
export async function isMatriculeLocked(matricule: string): Promise<boolean> {
  const redis = getRedis();
  if (!redis) return false;
  return ((await redis.get<number>(`${FAILURES_PREFIX}${matricule}`)) || 0) >= MAX_FAILURES;
}

async function recordFailure(matricule: string) {
  const redis = getRedis();
  if (!redis) return;
  const key = `${FAILURES_PREFIX}${matricule}`;
  const count = await redis.incr(key);
  if (count === 1) await redis.expire(key, LOCK_SECONDS);
}

/** Compte si le mot de passe est bon, sinon null (et l'échec est compté). */
export async function verifyMdtCredentials(matricule: string, password: string): Promise<MdtAccount | null> {
  const account = await getMdtAccount(matricule);
  // Identifiant inconnu : on calcule quand même une empreinte, pour que le temps de réponse ne
  // révèle pas quels identifiants existent.
  const ok = account ? await checkPassword(password, account.passwordHash) : (await checkPassword(password, DUMMY_HASH), false);
  if (!ok) {
    await recordFailure(matricule);
    return null;
  }
  await getRedis()?.del(`${FAILURES_PREFIX}${matricule}`);
  return account;
}
