import type { ComponentType } from "react";
import {
  Handshake,
  Ban,
  Megaphone,
  Mic,
  Ticket,
  Shield,
  IdCard,
  Drama,
  EyeOff,
  Zap,
  Crosshair,
  PowerOff,
  ShieldCheck,
  HeartPulse,
  Scale,
  Building2,
  AlertTriangle,
  ScrollText,
  Siren,
} from "lucide-react";
import GalleryBanner from "../components/GalleryBanner";

type Rule = { icon: ComponentType<{ className?: string }>; title: string; desc: string };

const DISCORD_RULES: Rule[] = [
  {
    icon: Handshake,
    title: "Respect",
    desc: "Insultes, harcèlement, propos racistes/homophobes/discriminatoires, provocations ou dénigrement d'un membre ou du staff sont strictement interdits.",
  },
  {
    icon: Ban,
    title: "Contenu",
    desc: "Aucun contenu NSFW, choquant, violent ou illégal. Pas de propos politiques ou religieux à caractère polémique en dehors des salons prévus à cet effet.",
  },
  {
    icon: Megaphone,
    title: "Spam & publicité",
    desc: "Spam de messages, de mentions ou de réactions interdit. Toute publicité (serveurs, réseaux, produits) sans autorisation du staff entraîne un ban immédiat.",
  },
  {
    icon: Mic,
    title: "Vocaux",
    desc: "Pas de son dérangeant (musique forte, micro qui traîne, soundboard abusif), pas de changement de pseudo/photo pour usurper un autre membre ou le staff.",
  },
  {
    icon: Ticket,
    title: "Tickets & signalements",
    desc: "Utilise le système de tickets pour toute demande d'aide, signalement ou candidature. Ne dérange pas le staff en message privé sans raison valable.",
  },
  {
    icon: Shield,
    title: "Staff",
    desc: "Les décisions du staff sont à respecter. Tout désaccord se règle calmement, via un ticket — jamais publiquement ni en contestant en boucle un salon.",
  },
  {
    icon: IdCard,
    title: "Identité",
    desc: "Pseudo et photo de profil doivent rester corrects et lisibles (pas de caractères spéciaux illisibles, pas de contenu choquant).",
  },
];

const FIVEM_RULES: Rule[] = [
  {
    icon: Drama,
    title: "Roleplay de qualité",
    desc: "Reste dans ton personnage à tout moment. Le RP doit rester cohérent, réaliste et développé — pas de comportements absurdes ou hors-sujet.",
  },
  {
    icon: EyeOff,
    title: "Metagaming",
    desc: "Interdiction d'utiliser une information obtenue hors RP (Discord, stream, vocal externe) dans le jeu. Ce que ton personnage ne sait pas IG, il ne l'utilise pas.",
  },
  {
    icon: Zap,
    title: "Powergaming",
    desc: "Interdiction de forcer une action sur un autre joueur sans lui laisser de chance de réagir (RP forcé). Toute action doit laisser une possibilité de réponse.",
  },
  {
    icon: Crosshair,
    title: "RDM / VDM",
    desc: "Random Death Match (tuer sans raison ni RP amené) et Vehicle Death Match (écraser volontairement sans contexte RP) sont interdits et sanctionnés lourdement.",
  },
  {
    icon: PowerOff,
    title: "Combat log",
    desc: "Se déconnecter pour éviter les conséquences d'une situation RP (arrestation, poursuite, braquage...) est strictement interdit.",
  },
  {
    icon: ShieldCheck,
    title: "Chaîne de commandement",
    desc: "FDO (Police/Shérif), Pompiers/EMS et Justice doivent respecter leur hiérarchie et leurs procédures internes. Tout abus de pouvoir est sanctionné.",
  },
  {
    icon: HeartPulse,
    title: "RP médical & interventions",
    desc: "Laisse le temps aux services d'intervention (FDO, Pompiers) d'agir avant d'escalader une situation. Ne coupe jamais un RP médical ou une intervention en cours.",
  },
  {
    icon: Scale,
    title: "Peines & lois",
    desc: "Le barème des peines et le code pénal en vigueur sont ceux communiqués par la Justice/FDO en jeu. L'ignorance des lois RP n'excuse pas une infraction.",
  },
  {
    icon: Building2,
    title: "Vie civile & entreprises",
    desc: "Les activités légales et illégales doivent rester crédibles et amenées par du RP — pas de scénarios exploités uniquement pour l'aspect économique.",
  },
  {
    icon: AlertTriangle,
    title: "Signalement",
    desc: "Tout abus (RDM, VDM, metagaming, powergaming...) se signale via un ticket Signalement, avec preuves (clip, capture) si possible.",
  },
];

function RuleList({ rules }: { rules: Rule[] }) {
  return (
    <div className="mt-6 space-y-4">
      {rules.map((rule, i) => {
        const Icon = rule.icon;
        return (
          <div key={rule.title} className="rounded-xl border border-border bg-background-elevated p-5">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold">
              <Icon className="h-4 w-4 shrink-0" />
              <span>
                {i + 1}. {rule.title}
              </span>
            </h3>
            <p className="mt-2 text-sm text-foreground-muted">{rule.desc}</p>
          </div>
        );
      })}
    </div>
  );
}

export default function ReglementPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <GalleryBanner className="mb-8" />
      <div className="mb-12 text-center">
        <h1 className="font-display text-3xl font-semibold uppercase tracking-wide">Règlement</h1>
        <p className="mx-auto mt-3 max-w-xl text-foreground-muted">
          Le règlement officiel de California Law Keepers, identique à celui du serveur Discord.
          Toute infraction peut entraîner un avertissement, un timeout, un kick ou un ban selon la
          gravité.
        </p>
      </div>

      <section className="mb-14">
        <span className="inline-flex items-center rounded-full border border-clk-primary/40 bg-clk-primary/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-clk-primary">
          Discord
        </span>
        <h2 className="mt-3 flex items-center gap-2 font-display text-xl font-semibold uppercase tracking-wide">
          <ScrollText className="h-5 w-5" /> Règlement Discord
        </h2>
        <p className="mt-1 text-sm text-foreground-muted">
          S&apos;applique à l&apos;ensemble du serveur Discord.
        </p>
        <RuleList rules={DISCORD_RULES} />
      </section>

      <section>
        <span className="inline-flex items-center rounded-full border border-clk-danger/40 bg-clk-danger/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-clk-danger">
          FiveM
        </span>
        <h2 className="mt-3 flex items-center gap-2 font-display text-xl font-semibold uppercase tracking-wide">
          <Siren className="h-5 w-5" /> Règlement RP
        </h2>
        <p className="mt-1 text-sm text-foreground-muted">
          S&apos;applique en jeu, sur le serveur FiveM. Complète les règles Discord et prime dès
          que tu es connecté en RP.
        </p>
        <RuleList rules={FIVEM_RULES} />
      </section>
    </div>
  );
}
