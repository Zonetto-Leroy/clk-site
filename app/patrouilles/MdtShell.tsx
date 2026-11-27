"use client";

import { useEffect, type CSSProperties, type ReactNode } from "react";

/**
 * Cadre plein écran du terminal MDT : recouvre l'en-tête et le pied de page du site et
 * applique un thème sombre en redéfinissant les variables de couleur du site. Les composants
 * réutilisés (carte, recherche postale) passent ainsi en sombre sans être modifiés.
 */
export const MDT_THEME = {
  "--background": "#070d1a",
  "--background-elevated": "#0c1527",
  "--foreground": "#dbe4f3",
  "--foreground-muted": "#7d8aa3",
  "--border": "#1b2842",
} as CSSProperties;

export default function MdtShell({ children }: { children: ReactNode }) {
  // La page du site derrière le terminal ne doit pas défiler.
  useEffect(() => {
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = previous;
    };
  }, []);

  return (
    <div style={MDT_THEME} className="fixed inset-0 z-[100] flex flex-col bg-background font-sans text-foreground">
      {children}
    </div>
  );
}
