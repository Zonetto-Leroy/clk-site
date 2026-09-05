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
  Headset,
  type LucideIcon,
} from "lucide-react";
import HeroVideo from "./components/HeroVideo";
import ServerStats from "./components/ServerStats";
import LiveWidget from "./components/LiveWidget";
import HomeGalleryCarousel from "./components/HomeGalleryCarousel";
import ChangelogSection from "./components/ChangelogSection";
import { fetchGalleryImages } from "@/lib/discord";

const DISCORD_INVITE_URL = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL || "#";

type Department = {
  name: string;
  full: string;
  desc: string;
  category: "Forces de l'ordre" | "Secours" | "Support";
  icon: LucideIcon;
  logo?: string;
};

const DEPARTMENTS: Department[] = [
  {
    name: "LAPD",
    full: "Los Angeles Police Department",
    desc: "Patrouilles urbaines, maintien de l'ordre et interventions au sein de la ville de Los Angeles.",
    category: "Forces de l'ordre",
    icon: Shield,
    logo: "/logo-lapd.png",
  },
  {
    name: "LASD",
    full: "Los Angeles Sheriff's Department",
    desc: "Sécurité à l'échelle du comté, unités spécialisées et gestion des zones hors juridiction LAPD.",
    category: "Forces de l'ordre",
    icon: Shield,
    logo: "/logo-lasd.png",
  },
  {
    name: "CHP",
    full: "California Highway Patrol",
    desc: "Patrouille et contrôle du réseau routier de l'État, interventions sur autoroutes et grands axes.",
    category: "Forces de l'ordre",
    icon: Siren,
    logo: "/logo-chp.png",
  },
  {
    name: "LAFD",
    full: "Los Angeles Fire Department",
    desc: "Secours à personne et lutte contre les incendies à l'intérieur de la ville de Los Angeles.",
    category: "Secours",
    icon: Flame,
    logo: "/logo-lafd.png",
  },
  {
    name: "DISPATCH",
    full: "California Law Keepers Dispatch",
    desc: "Réception des appels d'urgence, coordination radio et répartition des unités sur le terrain.",
    category: "Support",
    icon: Headset,
    logo: "/logo-dispatch.png",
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

function shuffle<T>(items: T[]): T[] {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export default async function Home() {
  const galleryChannelId = process.env.GALLERY_CHANNEL_ID;
  const galleryPool = galleryChannelId ? (await fetchGalleryImages(galleryChannelId, 40)) : [];
  const galleryImages = shuffle(galleryPool).slice(0, 10);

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
              "group rounded-xl border border-border bg-background-elevated p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-clk-danger/60 hover:shadow-lg hover:shadow-clk-danger/5";
            const content = (
              <>
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-clk-danger/10 transition-colors duration-200 group-hover:bg-clk-danger/15">
                  <Icon className="h-7 w-7 text-clk-danger" strokeWidth={1.75} />
                </span>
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

      <ChangelogSection />

      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <h2 className="text-center font-display text-2xl font-semibold uppercase tracking-wide">
          Départements
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-sm text-foreground-muted">
          Cinq départements jouables, entre forces de l&apos;ordre, secours et coordination.
        </p>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
          {DEPARTMENTS.map((dept) => {
            const isLaw = dept.category === "Forces de l'ordre";
            return (
              <div
                key={dept.name}
                className={`flex flex-col items-center rounded-xl border border-border bg-background-elevated p-6 text-center transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${
                  isLaw ? "hover:border-clk-primary/60 hover:shadow-clk-primary/5" : "hover:border-clk-danger/60 hover:shadow-clk-danger/5"
                }`}
              >
                {dept.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={dept.logo} alt={`Logo ${dept.name}`} className="h-20 w-20 object-contain" />
                ) : (
                  <span
                    className={`flex h-20 w-20 items-center justify-center rounded-full ${
                      isLaw ? "bg-clk-primary/10" : "bg-clk-danger/10"
                    }`}
                  >
                    <dept.icon
                      className={isLaw ? "h-9 w-9 text-clk-primary" : "h-9 w-9 text-clk-danger"}
                      strokeWidth={1.75}
                    />
                  </span>
                )}
                <span
                  className={`mt-4 inline-flex items-center rounded-full px-3 py-0.5 text-[10px] font-semibold uppercase tracking-widest ${
                    isLaw ? "bg-clk-primary/10 text-clk-primary" : "bg-clk-danger/10 text-clk-danger"
                  }`}
                >
                  {dept.category}
                </span>
                <h3 className="mt-3 font-display text-lg font-semibold">{dept.name}</h3>
                <p className="text-xs text-foreground-muted">{dept.full}</p>
                <p className="mt-2 text-sm text-foreground-muted">{dept.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
