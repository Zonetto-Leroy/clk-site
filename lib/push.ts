import webpush from "web-push";
import { getRedis } from "./redis";

const SUBSCRIPTIONS_KEY = "push:subscriptions";
const LAST_NOTIFIED_SESSION_KEY = "push:sessions:last-notified-id";

export type PushSubscriptionJSON = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
};

function configureWebPush(): boolean {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) return false;
  webpush.setVapidDetails(subject, publicKey, privateKey);
  return true;
}

/** Un abonnement par navigateur, dédupliqué par endpoint. */
export async function saveSubscription(sub: PushSubscriptionJSON): Promise<boolean> {
  const redis = getRedis();
  if (!redis) return false;
  await redis.hset(SUBSCRIPTIONS_KEY, { [sub.endpoint]: sub });
  return true;
}

export async function removeSubscription(endpoint: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  await redis.hdel(SUBSCRIPTIONS_KEY, endpoint);
}

/** Envoie une notification à tous les abonnés ; purge les abonnements expirés/invalides (410/404). */
export async function broadcastPush(payload: { title: string; body: string; url?: string }): Promise<void> {
  const redis = getRedis();
  if (!redis || !configureWebPush()) return;

  const all = (await redis.hgetall<Record<string, PushSubscriptionJSON>>(SUBSCRIPTIONS_KEY)) || {};

  await Promise.all(
    Object.entries(all).map(async ([endpoint, sub]) => {
      try {
        await webpush.sendNotification(sub as unknown as webpush.PushSubscription, JSON.stringify(payload));
      } catch (err) {
        const statusCode = (err as { statusCode?: number })?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await redis.hdel(SUBSCRIPTIONS_KEY, endpoint);
        }
      }
    })
  );
}

/** ID de la dernière session RP pour laquelle un push a déjà été envoyé (dédup entre exécutions du cron). */
export async function getLastNotifiedSessionId(): Promise<string | null> {
  const redis = getRedis();
  if (!redis) return null;
  return (await redis.get<string>(LAST_NOTIFIED_SESSION_KEY)) ?? null;
}

export async function setLastNotifiedSessionId(id: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  await redis.set(LAST_NOTIFIED_SESSION_KEY, id);
}
