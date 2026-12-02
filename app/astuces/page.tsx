import Link from "next/link";
import { ArrowRight, Building2, GraduationCap, Keyboard, Siren, type LucideIcon } from "lucide-react";
import { getSession, isStaff } from "@/lib/auth";
import { ASTUCES, GUIDES, SERVER_EXPLAINED } from "@/lib/astuces";
import PageHeader from "@/app/components/PageHeader";
import AstucesExplorer from "./AstucesExplorer";

const SERVER_ICONS: Record<string, LucideIcon> = { polsim: Siren, parcours: GraduationCap, entreprise: Building2 };

export const metadata = { title: "Astuces · California Law Keepers" };

export default async function AstucesPage() {
  const session = await getSession();
  const staff = isStaff(session);
  // Les commandes du staff (et celles qui permettent de semer le désordre) ne sont jamais envoyées aux autres.
  const astuces = staff ? ASTUCES : ASTUCES.filter((a) => !a.staffOnly);

  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <PageHeader
        eyebrow="Guide du joueur"
        title="Astuces"
        description="Le fonctionnement de CLK, toutes les touches et commandes du serveur, et le mode d'emploi des gros scripts. Les touches se changent dans Paramètres > Raccourcis clavier > FiveM."
      />

      {/* Explication du serveur */}
      <section id="serveur" className="mb-20 scroll-mt-28">
        <div className="mb-8 text-center">
          <span className="inline-flex items-center rounded-full border border-clk-gold/40 bg-clk-gold/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-clk-gold">
            Bienvenue
          </span>
          <h2 className="clk-title mt-4 font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">Explication du serveur</h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {SERVER_EXPLAINED.map((point) => {
            const Icon = SERVER_ICONS[point.id] ?? Siren;
            return (
              <article
                key={point.id}
                className="group flex flex-col rounded-2xl border border-border border-t-2 border-t-clk-gold bg-background-elevated p-6 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:shadow-[0_18px_50px_-12px_rgb(122_162_247/0.35)]"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-clk-accent/15 text-clk-accent transition-transform duration-500 group-hover:scale-110">
                  <Icon className="h-6 w-6" strokeWidth={1.75} />
                </span>
                <h3 className="mt-4 font-display text-xl font-semibold uppercase tracking-wide">{point.title}</h3>
                <p className="mt-2 text-sm text-foreground-muted">{point.text}</p>
                <ul className="mt-4 space-y-2 border-t border-white/[0.06] pt-4">
                  {point.points.map((p) => (
                    <li key={p} className="flex gap-2 text-sm text-foreground-muted">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-clk-gold" />
                      {p}
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
        <div className="mt-8 text-center">
          <Link
            href="/candidater"
            className="inline-flex items-center gap-2 rounded-full bg-clk-danger px-5 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgb(229_72_77/0.35)] hover:-translate-y-px"
          >
            Commencer : candidature Membre CLK <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <AstucesExplorer astuces={astuces} isStaff={staff} />

      <section id="guides" className="mt-20 scroll-mt-28">
        <div className="mb-8 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-clk-accent/40 bg-clk-accent/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-clk-accent">
            <Keyboard className="h-3.5 w-3.5" /> Pas à pas
          </span>
          <h2 className="clk-title mt-4 font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">Guides des scripts</h2>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {GUIDES.map((guide) => (
            <article
              key={guide.id}
              id={`guide-${guide.id}`}
              className="flex flex-col rounded-2xl border border-border border-t-2 border-t-clk-gold bg-background-elevated p-6"
            >
              <h3 className="font-display text-xl font-semibold uppercase tracking-wide">{guide.title}</h3>
              <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-clk-gold">{guide.who}</p>
              <ol className="mt-4 flex-1 space-y-2.5">
                {guide.steps.map((step, i) => (
                  <li key={step} className="flex gap-3 text-sm text-foreground-muted">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-clk-accent/15 text-[11px] font-bold text-clk-accent">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
              {guide.href && (
                <Link
                  href={guide.href.url}
                  className="mt-5 inline-flex items-center gap-2 self-start rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-semibold hover:border-clk-accent/50 hover:bg-clk-accent/10"
                >
                  {guide.href.label} <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
