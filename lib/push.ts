import webpush from "web-push";
import { getRedis } from "./redis";

const SUBSCRIPTIONS_KEY = "push:subscriptions";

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
