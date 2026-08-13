"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Fondu d'entrée à chaque changement de page — la clé sur le pathname force React à
 * remonter ce wrapper à chaque navigation, ce qui rejoue l'animation clk-fade-in
 * (déjà utilisée ailleurs sur le site) sur le nouveau contenu.
 */
export default function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div key={pathname} className="clk-page-fade-in">
      {children}
    </div>
  );
}
