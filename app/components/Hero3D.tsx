"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

// three.js (~150 Ko compressés) n'est téléchargé que si la 3D est réellement affichée.
const Hero3DScene = dynamic(() => import("./Hero3DScene"), { ssr: false });

/** WebGL disponible dans ce navigateur. */
function canRender3D(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * Fond 3D du hero, posé par-dessus l'image fixe (qui reste visible tant que la scène charge, et
 * pour les navigateurs sans WebGL). Réglage « réduire les animations » : scène fixe.
 * La scène se met en pause quand le hero sort de l'écran.
 */
export default function Hero3D() {
  const ref = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [calm, setCalm] = useState(false);
  const [active, setActive] = useState(true);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    // Détection après le premier rendu (le serveur ne connaît ni WebGL ni l'écran).
    const timer = setTimeout(() => {
      if (!canRender3D()) return;
      setMobile(window.matchMedia("(max-width: 767px), (pointer: coarse)").matches);
      setCalm(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      setEnabled(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!enabled || !ref.current) return;
    const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), { threshold: 0 });
    observer.observe(ref.current);
    // Fondu d'entrée une fois la scène montée.
    const timer = setTimeout(() => setShown(true), 300);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`absolute inset-0 transition-opacity duration-1000 ${shown ? "opacity-100" : "opacity-0"}`}
      style={{ background: "radial-gradient(ellipse at 12% 45%, #1d3b72 0%, #0d1730 38%, #070b15 75%)" }}
    >
      {/* Fines lignes verticales, comme une grille de plan. */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: "repeating-linear-gradient(90deg, rgba(122,162,247,0.07) 0 1px, transparent 1px 12.5%)" }}
      />
      <Hero3DScene mobile={mobile} calm={calm} active={active} />
    </div>
  );
}
