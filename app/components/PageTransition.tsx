"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// Pages plein écran (terminal MDT) : le fondu applique un transform, qui ferait se
// positionner leur calque "fixed" par rapport à ce wrapper au lieu de la fenêtre.
const FULLSCREEN_ROUTES = ["/patrouilles"];

/**
 * Fondu d'entrée à chaque changement de page — la clé sur le pathname force React à
 * remonter ce wrapper à chaque navigation, ce qui rejoue l'animation clk-fade-in
 * (déjà utilisée ailleurs sur le site) sur le nouveau contenu.
 */
export default function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div key={pathname} className={FULLSCREEN_ROUTES.includes(pathname) ? undefined : "clk-page-fade-in"}>
      {children}
    </div>
  );
}
