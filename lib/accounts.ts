import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { getRedis } from "./redis";

const ACCOUNT_PREFIX = "account:"; // account:<discordId> -> Account
const EMAIL_INDEX_PREFIX = "account:byEmail:"; // account:byEmail:<email> -> discordId
const VERIFY_PREFIX = "account:verify:"; // account:verify:<token> -> discordId
const VERIFY_TTL_SECONDS = 60 * 60; // 1h pour cliquer le lien avant qu'il expire

export type Account = {
  discordId: string;
  email: string;
  passwordHash: string;
  emailVerified: boolean;
  createdAt: string;
};

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function getAccountByDiscordId(discordId: string): Promise<Account | null> {
  const redis = getRedis();
  if (!redis) return null;
  return (await redis.get<Account>(`${ACCOUNT_PREFIX}${discordId}`)) || null;
}

export async function getAccountByEmail(email: string): Promise<Account | null> {
  const redis = getRedis();
  if (!redis) return null;
  const discordId = await redis.get<string>(`${EMAIL_INDEX_PREFIX}${normalizeEmail(email)}`);
  if (!discordId) return null;
  return getAccountByDiscordId(discordId);
}

/** Definit/remplace l'email + mot de passe d'un compte deja identifie via Discord, et
 * renvoie un jeton de verification a usage unique (a envoyer par email, voir lib/email.ts). */
export async function setPassword(
  discordId: string,
  email: string,
  password: string
): Promise<{ account: Account; verifyToken: string } | { error: string }> {
  const redis = getRedis();
  if (!redis) return { error: "Base indisponible" };

  const normalized = normalizeEmail(email);
  const existing = await getAccountByEmail(normalized);
  if (existing && existing.discordId !== discordId) {
    return { error: "Cet email est déjà utilisé par un autre compte." };
  }

  // Si le compte changeait d'email, libere l'ancien index pour ne pas le laisser pointer dans le vide.
  const previous = await getAccountByDiscordId(discordId);
  if (previous && previous.email !== normalized) {
    await redis.del(`${EMAIL_INDEX_PREFIX}${previous.email}`);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const account: Account = {
    discordId,
    email: normalized,
    passwordHash,
    emailVerified: false,
    createdAt: previous?.createdAt || new Date().toISOString(),
  };

  await redis.set(`${ACCOUNT_PREFIX}${discordId}`, account);
  await redis.set(`${EMAIL_INDEX_PREFIX}${normalized}`, discordId);

  const verifyToken = randomBytes(24).toString("hex");
  await redis.set(`${VERIFY_PREFIX}${verifyToken}`, discordId, { ex: VERIFY_TTL_SECONDS });

  return { account, verifyToken };
}

export async function verifyPassword(email: string, password: string): Promise<Account | null> {
  const account = await getAccountByEmail(email);
  if (!account) return null;
  const ok = await bcrypt.compare(password, account.passwordHash);
  return ok ? account : null;
}

export async function consumeVerifyToken(token: string): Promise<Account | null> {
  const redis = getRedis();
  if (!redis) return null;

  const discordId = await redis.get<string>(`${VERIFY_PREFIX}${token}`);
  if (!discordId) return null;
  await redis.del(`${VERIFY_PREFIX}${token}`);

  const account = await getAccountByDiscordId(discordId);
  if (!account) return null;

  account.emailVerified = true;
  await redis.set(`${ACCOUNT_PREFIX}${discordId}`, account);
  return account;
}
