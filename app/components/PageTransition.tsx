"use client";

import { usePathname } from "next/navigation";
import { ViewTransition, type ReactNode } from "react";

// Pages plein écran (terminal MDT) : pas d'animation de page, le terminal a sa propre mise en scène.
const FULLSCREEN_ROUTES = ["/patrouilles"];

/**
 * Transition entre les pages : React <ViewTransition> (API View Transitions du navigateur).
 * La clé sur le chemin fait sortir l'ancienne page (classe page-exit) et entrer la nouvelle
 * (page-enter) pendant la navigation ; les animations sont dans globals.css. Navigateur sans
 * View Transitions : la page change simplement, sans erreur.
 */
export default function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (FULLSCREEN_ROUTES.includes(pathname)) return <>{children}</>;
  return (
    <ViewTransition key={pathname} enter="page-enter" exit="page-exit" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
