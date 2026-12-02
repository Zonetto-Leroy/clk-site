import Link from "next/link";
import { ArrowRight, Keyboard } from "lucide-react";
import { getSession, isStaff } from "@/lib/auth";
import { ASTUCES, GUIDES } from "@/lib/astuces";
import PageHeader from "@/app/components/PageHeader";
import AstucesExplorer from "./AstucesExplorer";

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
        description="Toutes les touches et commandes du serveur, et le mode d'emploi des gros scripts. Les touches se changent dans Paramètres > Raccourcis clavier > FiveM."
      />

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
