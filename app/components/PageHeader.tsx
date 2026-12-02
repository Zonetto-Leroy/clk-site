import type { ReactNode } from "react";
import PageAccent from "./PageAccent";
import type { AccentVariant } from "./PageAccentScene";

const EYEBROW_TONES = {
  gold: "border-clk-gold/40 bg-clk-gold/10 text-clk-gold",
  accent: "border-clk-accent/40 bg-clk-accent/10 text-clk-accent",
  danger: "border-clk-danger/40 bg-clk-danger/10 text-clk-danger",
};

/**
 * En-tête commun à toutes les pages : petit objet 3D (insigne CLK ou comté de LA), étiquette,
 * grand titre en dégradé, texte d'introduction. Centré par défaut ; "left" pour les pages staff,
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
        <span
          className={`inline-flex items-center rounded-full border px-4 py-1 text-xs font-semibold uppercase tracking-widest ${EYEBROW_TONES[eyebrowTone]}`}
        >
          {eyebrow}
        </span>
      )}
      <h1
        className={`font-display text-4xl font-bold uppercase leading-[1.05] tracking-wide sm:text-5xl ${eyebrow ? "mt-4" : ""}`}
      >
        {/* Dégradé porté par un span : sur un titre de deux lignes, chaque ligne a son propre dégradé. */}
        <span className="clk-title">{title}</span>
      </h1>
      <div className={`clk-title-rule mt-4 ${centered ? "mx-auto" : ""}`} />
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
