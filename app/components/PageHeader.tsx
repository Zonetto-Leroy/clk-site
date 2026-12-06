import type { ReactNode } from "react";
import PageAccent from "./PageAccent";
import type { AccentVariant } from "./PageAccentScene";

// Étiquette au-dessus du titre : texte mono discret. Seul « danger » garde une couleur (accès refusé).
const EYEBROW_TONES = {
  gold: "text-foreground-muted",
  accent: "text-foreground-muted",
  danger: "text-clk-danger",
};

/**
 * En-tête commun à toutes les pages : petit objet 3D (insigne CLK ou comté de LA), étiquette,
 * grand titre, texte d'introduction. Centré par défaut ; "left" pour les pages staff,
 * l'objet 3D passe alors à droite.
 */
export default function PageHeader({
  title,
  eyebrow,
  eyebrowTone = "gold",
  description,
  accent = "badge",
  align = "center",
  className = "mb-12",
  children,
}: {
  title: ReactNode;
  eyebrow?: ReactNode;
  eyebrowTone?: keyof typeof EYEBROW_TONES;
  description?: ReactNode;
  accent?: AccentVariant | "none";
  align?: "center" | "left";
  className?: string;
  children?: ReactNode;
}) {
  const centered = align === "center";
  const text = (
    <div className={centered ? "text-center" : "min-w-0 flex-1"}>
      {eyebrow && (
        <p className={`font-mono text-xs ${EYEBROW_TONES[eyebrowTone]}`}>{eyebrow}</p>
      )}
      <h1
        className={`font-display text-4xl font-medium uppercase leading-[1.05] tracking-wide sm:text-5xl ${eyebrow ? "mt-3" : ""}`}
      >
        {title}
      </h1>
      {description && (
        <div className={`mt-4 text-foreground-muted ${centered ? "mx-auto max-w-2xl" : "max-w-2xl"}`}>{description}</div>
      )}
      {children}
    </div>
  );

  if (centered) {
    return (
      <header className={className} data-reveal>
        {accent !== "none" && <PageAccent variant={accent} className="mx-auto -mt-6 mb-2 h-40 w-40 sm:h-48 sm:w-48" />}
        {text}
      </header>
    );
  }

  return (
    <header className={`flex items-center gap-8 ${className}`} data-reveal>
      {text}
      {accent !== "none" && <PageAccent variant={accent} className="hidden h-40 w-40 shrink-0 sm:block" />}
    </header>
  );
}
