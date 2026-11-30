// server/utils/push.js
import * as webpush from "web-push";

const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;

if (VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(
    VAPID_SUBJECT || "mailto:admin@murmur.app",
    VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY
  );
}

/**
 * Send a Web Push notification to all subscriptions for a user.
 * Silently drops expired/invalid subscriptions from the DB.
 */
export const sendPushToUser = async (userDoc, payload) => {
  if (!VAPID_PUBLIC_KEY || !userDoc.pushSubscriptions?.length) return;

  const payloadStr = typeof payload === "string" ? payload : JSON.stringify(payload);
  const toRemove = [];

  await Promise.allSettled(
    userDoc.pushSubscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } },
          payloadStr
        );
      } catch (err) {
        // 410 Gone or 404 means subscription is expired/unsubscribed
        if (err.statusCode === 410 || err.statusCode === 404) {
          toRemove.push(sub.endpoint);
        }
      }
    })
  );

  if (toRemove.length > 0) {
    userDoc.pushSubscriptions = userDoc.pushSubscriptions.filter(
      (s) => !toRemove.includes(s.endpoint)
    );
    await userDoc.save();
  }
};
