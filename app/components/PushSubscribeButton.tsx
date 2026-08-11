"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}

export default function PushSubscribeButton() {
  const [supported, setSupported] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
      if (!process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY) return;
      const reg = await navigator.serviceWorker.register("/sw.js");
      const sub = await reg.pushManager.getSubscription();
      if (cancelled) return;
      setSupported(true);
      setSubscribed(!!sub);
    }

    init();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!supported) return null;

  const toggle = async () => {
    setBusy(true);
    setError(null);
    try {
      const reg = await navigator.serviceWorker.ready;
      if (subscribed) {
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          await fetch("/api/push/unsubscribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: sub.endpoint }),
          });
          await sub.unsubscribe();
        }
        setSubscribed(false);
      } else {
        if (Notification.permission === "denied") {
          setError("Notifications bloquées pour ce site — autorise-les dans les réglages du navigateur.");
          return;
        }
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          setError("Permission refusée.");
          return;
        }

        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!),
        });

        const res = await fetch("/api/push/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(sub.toJSON()),
        });
        if (!res.ok) {
          await sub.unsubscribe();
          const data = await res.json().catch(() => null);
          setError(data?.error || "Le serveur n'a pas pu enregistrer l'abonnement.");
          return;
        }
        setSubscribed(true);
      }
    } catch (err) {
      console.error("Push subscription error:", err);
      setError("Une erreur est survenue.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative">
      <button
        onClick={toggle}
        disabled={busy}
        className="rounded-full border border-border p-2 text-foreground-muted transition-colors hover:border-clk-danger hover:text-foreground disabled:opacity-50"
        aria-label={subscribed ? "Désactiver les notifications" : "Activer les notifications"}
        title={error ?? (subscribed ? "Notifications activées" : "Activer les notifications")}
      >
        {subscribed ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
      </button>
      {error && (
        <p className="absolute right-0 top-full z-10 mt-1 w-56 rounded-lg border border-border bg-background-elevated p-2 text-xs text-clk-danger shadow-lg">
          {error}
        </p>
      )}
    </div>
  );
}
