import Link from "next/link";
import {
  UserPlus,
  ScrollText,
  Users,
  MessageCircle,
  ShieldCheck,
  CalendarDays,
  Shield,
  Siren,
  Flame,
  type LucideIcon,
} from "lucide-react";
import HeroVideo from "./components/HeroVideo";
import ServerStats from "./components/ServerStats";
import LiveWidget from "./components/LiveWidget";
import HomeGalleryCarousel from "./components/HomeGalleryCarousel";
import { fetchGalleryImages } from "@/lib/discord";

const DISCORD_INVITE_URL = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL || "#";

type Department = { name: string; full: string; desc: string; icon: LucideIcon };

const LAW_ENFORCEMENT: Department[] = [
  {
    name: "LAPD",
    full: "Los Angeles Police Department",
    desc: "Patrouilles urbaines, maintien de l'ordre et interventions au sein de la ville de Los Angeles.",
    icon: Shield,
  },
  {
    name: "LASD",
    full: "Los Angeles Sheriff's Department",
    desc: "Sécurité à l'échelle du comté, unités spécialisées et gestion des zones hors juridiction LAPD.",
    icon: Shield,
  },
  {
    name: "CHP",
    full: "California Highway Patrol",
    desc: "Patrouille et contrôle du réseau routier de l'État, interventions sur autoroutes et grands axes.",
    icon: Siren,
  },
];

const FIRE_RESCUE: Department[] = [
  {
    name: "LAFD",
    full: "Los Angeles Fire Department",
    desc: "Secours à personne et lutte contre les incendies à l'intérieur de la ville de Los Angeles.",
    icon: Flame,
  },
  {
    name: "LA(CO)FD",
    full: "Los Angeles County Fire Department",
    desc: "Secours à personne et lutte contre les incendies à l'échelle du comté de Los Angeles.",
    icon: Flame,
  },
];

type QuickLink = {
  title: string;
  desc: string;
  href: string;
  icon: LucideIcon;
  external?: boolean;
};

const QUICK_LINKS: QuickLink[] = [
  {
    title: "Candidater",
    desc: "Rejoins la communauté et postule à l'un de nos départements.",
    href: "/candidater",
    icon: UserPlus,
  },
  {
    title: "Règlement",
    desc: "Les règles du serveur à connaître avant de rôleplay.",
    href: "/reglement",
    icon: ScrollText,
  },
  {
    title: "Roster",
    desc: "L'annuaire des membres et de leurs grades.",
    href: "/roster",
    icon: Users,
  },
  {
    title: "Mon grade",
    desc: "Connecte-toi avec Discord pour voir ton rôle actuel.",
    href: "/profil",
    icon: ShieldCheck,
  },
  {
    title: "Sessions RP",
    desc: "Les prochains événements et sessions organisées.",
    href: "/sessions",
    icon: CalendarDays,
  },
  {
    title: "Discord",
    desc: "Rejoins le serveur officiel California Law Keepers.",
    href: DISCORD_INVITE_URL,
    icon: MessageCircle,
    external: true,
  },
];

export default async function Home() {
  const galleryChannelId = process.env.GALLERY_CHANNEL_ID;
  const galleryImages = galleryChannelId ? (await fetchGalleryImages(galleryChannelId, 10)) : [];

  return (
    <div>
      <section className="relative min-h-[75vh] overflow-hidden border-b border-border">
        <HeroVideo />
      </section>

      <LiveWidget />
      <ServerStats />

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_LINKS.map(({ title, desc, href, icon: Icon, external }) => {
            const cardClass =
              "group rounded-xl border border-border bg-background-elevated p-6 transition-colors hover:border-clk-danger/60";
            const content = (
              <>
                <Icon className="h-8 w-8 text-clk-danger" strokeWidth={1.75} />
                <h3 className="mt-4 font-display text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm text-foreground-muted">{desc}</p>
              </>
            );

            return external ? (
              <a key={title} href={href} target="_blank" rel="noreferrer" className={cardClass}>
                {content}
              </a>
            ) : (
              <Link key={title} href={href} className={cardClass}>
                {content}
              </Link>
            );
          })}
        </div>
      </section>

      {galleryImages.length > 0 && (
        <section className="mx-auto max-w-4xl px-4 py-4 sm:px-6">
          <h2 className="mb-8 text-center font-display text-2xl font-semibold uppercase tracking-wide">
            Galerie
          </h2>
          <HomeGalleryCarousel images={galleryImages} />
          <div className="mt-6 text-center">
            <Link href="/galerie" className="text-sm font-semibold text-clk-danger hover:underline">
              Voir toute la galerie →
            </Link>
          </div>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <h2 className="text-center font-display text-2xl font-semibold uppercase tracking-wide">
          Départements
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-sm text-foreground-muted">
          Cinq départements jouables, entre forces de l&apos;ordre et services de secours.
        </p>

        <div className="mt-10">
          <span className="inline-flex items-center rounded-full border border-clk-primary/40 bg-clk-primary/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-clk-primary">
            Forces de l&apos;ordre
          </span>
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {LAW_ENFORCEMENT.map((dept) => (
              <div
                key={dept.name}
                className="rounded-xl border border-border bg-background-elevated p-6 transition-colors hover:border-clk-primary/60"
              >
                <dept.icon className="h-8 w-8 text-clk-primary" strokeWidth={1.75} />
                <h3 className="mt-4 font-display text-lg font-semibold">{dept.name}</h3>
                <p className="text-xs text-foreground-muted">{dept.full}</p>
                <p className="mt-2 text-sm text-foreground-muted">{dept.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10">
          <span className="inline-flex items-center rounded-full border border-clk-danger/40 bg-clk-danger/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-clk-danger">
            Secours
          </span>
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FIRE_RESCUE.map((dept) => (
              <div
                key={dept.name}
                className="rounded-xl border border-border bg-background-elevated p-6 transition-colors hover:border-clk-danger/60"
              >
                <dept.icon className="h-8 w-8 text-clk-danger" strokeWidth={1.75} />
                <h3 className="mt-4 font-display text-lg font-semibold">{dept.name}</h3>
                <p className="text-xs text-foreground-muted">{dept.full}</p>
                <p className="mt-2 text-sm text-foreground-muted">{dept.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
