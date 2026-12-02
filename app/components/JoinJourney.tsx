import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
  Images,
  Lightbulb,
  MessageCircle,
  Radio,
  Siren,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";
import { OPEN_DEPARTMENTS, type DepartmentCode } from "@/lib/departments";
import CopyButton from "./CopyButton";

const DISCORD_INVITE_URL = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL || "#";
const CONNECT_COMMAND = "connect 217.145.72.102:30101";

type Path = {
  title: string;
  icon: LucideIcon;
  tone: "neutral" | "accent" | "danger";
  text: string;
  departments?: DepartmentCode[];
};

// Règle de parcours du serveur : on commence civil, ou par l'Académie pour la police ;
// secours et dispatch en candidature directe une fois Membre CLK.
const PATHS: Path[] = [
  {
    title: "Civil",
    icon: User,
    tone: "neutral",
    text: "Tu entres directement en ville : travail, business, histoires… La meilleure façon de découvrir Los Angeles.",
  },
  {
    title: "Forces de l'ordre",
    icon: GraduationCap,
    tone: "accent",
    text: "Passage obligatoire par l'Académie (LPA) : formation, examen, puis affectation.",
    departments: ["LAPD", "LASD", "CHP"],
  },
  {
    title: "Secours & Dispatch",
    icon: Siren,
    tone: "danger",
    text: "Candidature directe une fois Membre CLK, sur le site.",
    departments: ["LAFD", "AMR", "DISPATCH"],
  },
];

const PATH_TONES = {
  neutral: { ring: "border-white/10", icon: "bg-white/[0.06] text-foreground", glow: "group-hover:shadow-[0_18px_50px_-12px_rgb(255_255_255/0.15)]" },
  accent: { ring: "border-clk-accent/30", icon: "bg-clk-accent/15 text-clk-accent", glow: "group-hover:shadow-[0_18px_50px_-12px_rgb(122_162_247/0.4)]" },
  danger: { ring: "border-clk-danger/30", icon: "bg-clk-danger/15 text-clk-danger", glow: "group-hover:shadow-[0_18px_50px_-12px_rgb(229_72_77/0.4)]" },
};

const QUICK_ACCESS: { label: string; href: string; icon: LucideIcon }[] = [
  { label: "Sessions RP", href: "/sessions", icon: CalendarDays },
  { label: "Status du serveur", href: "/status", icon: Radio },
  { label: "Astuces", href: "/astuces", icon: Lightbulb },
  { label: "Roster", href: "/roster", icon: Users },
  { label: "Galerie", href: "/galerie", icon: Images },
  { label: "Mon profil", href: "/profil", icon: User },
];

function Step({
  n,
  title,
  icon: Icon,
  children,
}: {
  n: number;
  title: string;
  icon: LucideIcon;
  children: React.ReactNode;
}) {
  return (
    <li className="relative pl-16 sm:pl-20" data-reveal>
      {/* Pastille numérotée posée sur la ligne du parcours */}
      <span className="absolute left-0 top-0 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-clk-gold/50 bg-background font-display text-lg font-bold text-clk-gold shadow-[0_0_24px_rgb(201_162_74/0.25)] sm:h-12 sm:w-12">
        {n}
      </span>
      <div className="rounded-2xl border border-border bg-background-elevated p-5 sm:p-6">
        <h3 className="flex items-center gap-2.5 font-display text-xl font-semibold uppercase tracking-wide">
          <Icon className="h-5 w-5 text-clk-accent" strokeWidth={1.75} />
          {title}
        </h3>
        <div className="mt-2 text-sm text-foreground-muted">{children}</div>
      </div>
    </li>
  );
}

function StepLink({ href, children, external }: { href: string; children: React.ReactNode; external?: boolean }) {
  const className =
    "mt-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-semibold text-foreground hover:border-clk-accent/50 hover:bg-clk-accent/10 [&>svg]:transition-transform hover:[&>svg]:translate-x-0.5";
  return external ? (
    <a href={href} target="_blank" rel="noreferrer" className={className}>
      {children} <ArrowRight className="h-4 w-4" />
    </a>
  ) : (
    <Link href={href} className={className}>
      {children} <ArrowRight className="h-4 w-4" />
    </Link>
  );
}

/**
 * « Ton parcours sur CLK » (accueil) : les étapes pour rejoindre le serveur, de Discord à la première
 * connexion, avec la règle de parcours (civil, Académie pour la police, candidature directe pour
 * secours et dispatch). La ligne du parcours se remplit au défilement.
 */
export default function JoinJourney() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-20 sm:px-6">
      <div className="mx-auto mb-12 max-w-xl text-center" data-reveal>
        <span className="inline-flex items-center rounded-full border border-clk-gold/40 bg-clk-gold/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-clk-gold">
          Rejoindre CLK
        </span>
        <h2 className="clk-title mt-4 font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">
          Ton parcours sur le serveur
        </h2>
        <p className="mt-3 text-foreground-muted">
          De ta première visite à ta première patrouille : cinq étapes, et l&apos;équipe t&apos;accompagne à chacune.
        </p>
      </div>

      <ol className="clk-journey relative space-y-8">
        <Step n={1} title="Rejoins le Discord" icon={MessageCircle}>
          Toute la vie du serveur y passe : annonces, sessions, candidatures, entraide. Présente-toi, on t&apos;y attend.
          <div>
            <StepLink href={DISCORD_INVITE_URL} external>
              Rejoindre le Discord
            </StepLink>
          </div>
        </Step>

        <Step n={2} title="Lis le règlement" icon={BookOpenCheck}>
          Du RP sérieux, du respect, pas de freekill : les règles qui font la qualité des scènes sur CLK.
          <div>
            <StepLink href="/reglement">Lire le règlement</StepLink>
          </div>
        </Step>

        <Step n={3} title="Deviens Membre CLK" icon={ClipboardCheck}>
          Remplis la candidature sur le site ; le staff l&apos;étudie et te répond sur Discord. C&apos;est la porte d&apos;entrée
          vers tous les services.
          <div>
            <StepLink href="/candidater">Candidater</StepLink>
          </div>
        </Step>

        <Step n={4} title="Choisis ta voie" icon={Siren}>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {PATHS.map((path) => {
              const tone = PATH_TONES[path.tone];
              return (
                <div
                  key={path.title}
                  className={`group rounded-xl border ${tone.ring} bg-white/[0.02] p-4 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 ${tone.glow}`}
                >
                  <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${tone.icon}`}>
                    <path.icon className="h-5 w-5" strokeWidth={1.75} />
                  </span>
                  <p className="mt-3 font-display text-base font-semibold uppercase tracking-wide text-foreground">{path.title}</p>
                  <p className="mt-1 text-xs leading-relaxed">{path.text}</p>
                  {path.departments && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {path.departments.map((code) => (
                        <span
                          key={code}
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                            OPEN_DEPARTMENTS.includes(code)
                              ? "bg-clk-success/15 text-clk-success"
                              : "bg-white/[0.06] text-foreground-muted"
                          }`}
                          title={OPEN_DEPARTMENTS.includes(code) ? "Recrutement ouvert" : "Recrutement fermé pour le moment"}
                        >
                          {code}
                          {OPEN_DEPARTMENTS.includes(code) ? " · ouvert" : ""}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Step>

        <Step n={5} title="Connecte-toi en jeu" icon={Radio}>
          Lance FiveM, appuie sur <kbd className="rounded border border-white/15 bg-white/[0.06] px-1.5 py-0.5 font-mono text-xs">F8</kbd> et
          colle la commande :
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-clk-gold/30 bg-black/30 py-1.5 pl-4 pr-1.5 font-mono text-sm text-clk-gold">
            <span className="min-w-0 flex-1 truncate">{CONNECT_COMMAND}</span>
            <CopyButton value={CONNECT_COMMAND} />
          </div>
        </Step>
      </ol>

      {/* Accès rapides */}
      <div className="mt-14 flex flex-wrap justify-center gap-2.5" data-reveal>
        {QUICK_ACCESS.map(({ label, href, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-background-elevated px-4 py-2 text-sm text-foreground-muted hover:-translate-y-0.5 hover:border-clk-accent/50 hover:text-foreground"
          >
            <Icon className="h-4 w-4 text-clk-accent" strokeWidth={1.75} />
            {label}
          </Link>
        ))}
      </div>
    </section>
  );
}
