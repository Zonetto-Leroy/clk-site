"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { AccentVariant } from "./PageAccentScene";

// three.js n'est téléchargé que si un objet 3D est réellement affiché (souvent déjà en cache après l'accueil).
const PageAccentScene = dynamic(() => import("./PageAccentScene"), { ssr: false });

/**
 * Objet 3D d'en-tête de page. Rien n'est affiché sans WebGL ; avec « réduire les animations »,
 * l'objet est posé sans mouvement. Se met en pause hors de l'écran.
 */
export default function PageAccent({ variant, className = "" }: { variant: AccentVariant; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [calm, setCalm] = useState(false);
  const [active, setActive] = useState(true);

  useEffect(() => {
    // Détection après le premier rendu (le serveur ne connaît ni WebGL ni les préférences).
    const timer = setTimeout(() => {
      try {
        const canvas = document.createElement("canvas");
        if (!(canvas.getContext("webgl2") || canvas.getContext("webgl"))) return;
      } catch {
        return;
      }
      setCalm(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      setEnabled(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!enabled || !ref.current) return;
    const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [enabled]);

  return (
    <div ref={ref} aria-hidden="true" className={`relative ${className}`}>
      {/* Halo derrière l'objet */}
      <div className="pointer-events-none absolute inset-[15%] rounded-full bg-clk-accent/20 blur-3xl" />
      {enabled && (
        <div className="clk-accent-in absolute inset-0">
          <PageAccentScene variant={variant} calm={calm} active={active} />
        </div>
      )}
    </div>
  );
}
