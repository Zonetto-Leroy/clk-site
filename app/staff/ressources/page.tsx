import Link from "next/link";
import { ArrowRight, Car } from "lucide-react";
import PageHeader from "@/app/components/PageHeader";
import { RESSOURCES } from "./pages";

const ICONS = { car: Car };

export const metadata = { title: "Ressources · Staff CLK" };

/** Accueil de la catégorie : une carte par liste de référence (voir pages.ts). */
export default function RessourcesPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <PageHeader
        align="left"
        eyebrow="Équipe CLK"
        eyebrowTone="accent"
        accent="none"
        title="Ressources"
        description="Les listes de référence du serveur, à garder sous la main pendant une session."
        className="mb-10"
      />
      <div className="grid gap-4 sm:grid-cols-2">
        {RESSOURCES.map((page) => {
          const Icon = ICONS[page.icon];
          return (
            <Link
              key={page.href}
              href={page.href}
              className="group flex items-start gap-4 rounded-2xl border border-border bg-background-elevated p-5 hover:-translate-y-0.5 hover:border-clk-accent/40"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-clk-accent/15 text-clk-accent">
                <Icon className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 font-display text-lg font-semibold uppercase tracking-wide">
                  {page.label}
                  <ArrowRight className="h-4 w-4 text-foreground-muted transition-transform group-hover:translate-x-0.5" />
                </span>
                <span className="mt-1 block text-sm text-foreground-muted">{page.description}</span>
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
