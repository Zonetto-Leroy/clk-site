"use client";

import { useEffect } from "react";

/** Enregistre le service worker qui rend le site installable comme application. */
export default function PwaRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  return null;
}
