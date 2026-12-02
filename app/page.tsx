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
  HeartPulse,
  Download,
  type LucideIcon,
} from "lucide-react";
import HeroVideo from "./components/HeroVideo";
import ServerStats from "./components/ServerStats";
import LiveWidget from "./components/LiveWidget";
import HomeGalleryCarousel from "./components/HomeGalleryCarousel";
import ChangelogSection from "./components/ChangelogSection";
import { DepartmentCoin, DepartmentCoinsProvider } from "./components/DepartmentCoins";
import { fetchGalleryImages } from "@/lib/discord";
import { getSession } from "@/lib/auth";

const DISCORD_INVITE_URL = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL || "#";
const DESKTOP_APP_URL = process.env.NEXT_PUBLIC_DESKTOP_APP_URL || "#";

// Appli desktop encore en beta fermee : visible uniquement pour ces comptes le temps des
// tests, avant l'annonce publique. A retirer (et remettre la section visible a tous)
// une fois prete a lancer — voir la demande du 22/09.
const DESKTOP_APP_BETA_IDS = (process.env.DESKTOP_APP_BETA_DISCORD_IDS || "")
  .split(",")
  .map((id) => id.trim())
  .filter(Boolean);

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
    name: "AMR",
    full: "American Medical Response",
    desc: "Transport sanitaire et prise en charge médicale d'urgence sur l'ensemble du comté.",
    category: "Secours",
    icon: HeartPulse,
    logo: "/logo-amr.png",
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

const CATEGORY_STYLES: Record<Department["category"], { badge: string; icon: string; iconBg: string; border: string; hoverBorder: string }> = {
  "Forces de l'ordre": {
    badge: "bg-clk-accent/10 text-clk-accent",
    icon: "text-clk-accent",
    iconBg: "bg-clk-accent/10",
    border: "border-t-clk-accent",
    hoverBorder: "hover:border-clk-accent/60",
  },
  Secours: {
    badge: "bg-clk-danger/10 text-clk-danger",
    icon: "text-clk-danger",
    iconBg: "bg-clk-danger/10",
    border: "border-t-clk-danger",
    hoverBorder: "hover:border-clk-danger/60",
  },
  Support: {
    badge: "bg-clk-gold/10 text-clk-gold",
    icon: "text-clk-gold",
    iconBg: "bg-clk-gold/10",
    border: "border-t-clk-gold",
    hoverBorder: "hover:border-clk-gold/60",
  },
};

function shuffle<T>(items: T[]): T[] {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export default async function Home() {
  const [session, galleryChannelId] = [await getSession(), process.env.GALLERY_CHANNEL_ID];
  const galleryPool = galleryChannelId ? (await fetchGalleryImages(galleryChannelId, 40)) : [];
  const galleryImages = shuffle(galleryPool).slice(0, 10);
  const canSeeDesktopApp = Boolean(session && DESKTOP_APP_BETA_IDS.includes(session.discordId));

  return (
    <div>
      <section className="relative min-h-[75vh] overflow-hidden border-b border-border" data-no-reveal>
        <HeroVideo />
      </section>

      <LiveWidget />
      <ServerStats />

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_LINKS.map(({ title, desc, href, icon: Icon, external }) => {
            const cardClass =
              "group rounded-xl border border-border border-t-2 border-t-clk-gold bg-background-elevated p-6 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 hover:border-clk-accent/40 hover:border-t-clk-gold hover:shadow-[0_18px_50px_-12px_rgb(122_162_247/0.35)]";
            const content = (
              <>
                <span className="flex h-14 w-14 items-center justify-center rounded-md bg-clk-accent/10 transition-all duration-500 group-hover:scale-110 group-hover:bg-clk-accent/20">
                  <Icon className="h-7 w-7 text-clk-accent" strokeWidth={1.75} />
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

      {canSeeDesktopApp && (
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl border border-clk-accent/30 bg-clk-primary px-8 py-14 text-center sm:px-16">
          <div
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{
              background:
                "radial-gradient(ellipse 500px 300px at 15% 20%, rgba(215,38,61,0.35), transparent 60%), radial-gradient(ellipse 400px 300px at 85% 90%, rgba(184,144,47,0.3), transparent 60%)",
            }}
          />
          <div className="relative">
            <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-white/80">
              Nouveau
            </span>
            <h2 className="mt-4 font-display text-2xl font-semibold uppercase tracking-wide text-white sm:text-3xl">
              Passer par l&apos;application ?
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm text-white/70">
              La messagerie CLK dans une vraie application de bureau : salons, messages, mentions —
              sans passer par le navigateur.
            </p>
            <a
              href={DESKTOP_APP_URL}
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-clk-primary transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
            >
              <Download className="h-4 w-4" strokeWidth={2} />
              Télécharger pour Windows
            </a>
          </div>
        </div>
      </section>
      )}

      {galleryImages.length > 0 && (
        <section className="mx-auto max-w-4xl px-4 py-4 sm:px-6">
          <h2 className="clk-title mb-8 text-center font-display text-3xl font-bold uppercase tracking-wide">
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

      <section className="border-t border-border bg-clk-primary/[0.03] py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto flex max-w-xl flex-col items-center text-center">
            <span className="h-px w-12 bg-clk-gold" />
            <h2 className="clk-title mt-4 font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">
              Départements
            </h2>
            <p className="mt-2 text-sm text-foreground-muted">
              Six départements jouables, entre forces de l&apos;ordre, secours et coordination.
            </p>
          </div>

          <DepartmentCoinsProvider>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {DEPARTMENTS.map((dept) => {
              const style = CATEGORY_STYLES[dept.category];
              return (
                <div
                  key={dept.name}
                  className={`group flex flex-col items-center rounded-lg border border-border border-t-2 ${style.border} bg-background-elevated p-6 text-center transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 hover:shadow-[0_18px_50px_-12px_rgb(0_0_0/0.6)] ${style.hoverBorder}`}
                >
                  {dept.logo ? (
                    <DepartmentCoin logo={dept.logo} alt={`Logo ${dept.name}`} />
                  ) : (
                    <span className={`flex h-20 w-20 items-center justify-center rounded-md ${style.iconBg}`}>
                      <dept.icon className={`h-9 w-9 ${style.icon}`} strokeWidth={1.75} />
                    </span>
                  )}
                  <span
                    className={`mt-4 inline-flex items-center rounded-full px-3 py-0.5 text-[10px] font-semibold uppercase tracking-widest ${style.badge}`}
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
          </DepartmentCoinsProvider>
        </div>
      </section>
    </div>
  );
}
