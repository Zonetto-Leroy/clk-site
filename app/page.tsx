import Link from "next/link";
import {
  Shield,
  Siren,
  Flame,
  Headset,
  HeartPulse,
  Download,
  type LucideIcon,
} from "lucide-react";
import HeroVideo from "./components/HeroVideo";
import Inauguration from "./components/Inauguration";
import ServerStats from "./components/ServerStats";
import LiveWidget from "./components/LiveWidget";
import HomeGalleryCarousel from "./components/HomeGalleryCarousel";
import ChangelogSection from "./components/ChangelogSection";
import JoinJourney from "./components/JoinJourney";
import VehicleReel from "./components/VehicleReel";
import { DepartmentCoin, DepartmentCoinsProvider } from "./components/DepartmentCoins";
import { fetchGalleryImages } from "@/lib/discord";
import { getSession, isStaff } from "@/lib/auth";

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

// La catégorie d'un département n'est plus qu'un point de couleur à côté de son nom.
const CATEGORY_DOTS: Record<Department["category"], string> = {
  "Forces de l'ordre": "bg-clk-accent",
  Secours: "bg-clk-danger",
  Support: "bg-clk-gold",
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
      <Inauguration />

      <section className="relative min-h-[75vh] overflow-hidden border-b border-border" data-no-reveal>
        <HeroVideo />
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-8 pt-14 sm:px-6">
        <div className="mx-auto mb-10 flex max-w-xl flex-col items-center text-center">
          <h2 className="font-display text-3xl font-medium uppercase tracking-wide sm:text-4xl">Sur la route</h2>
          <p className="mt-2 text-sm text-foreground-muted">
            Patrouilles, SUV, hélicoptère, engins des secours : les véhicules de CLK, extraits du trailer officiel.
          </p>
        </div>
        <VehicleReel />
      </section>

      <LiveWidget />
      <ServerStats />

      <JoinJourney />

      {canSeeDesktopApp && (
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="rounded-2xl border border-border bg-clk-primary px-8 py-14 text-center sm:px-16">
          <div>
            <p className="font-mono text-xs text-white/70">Nouveau</p>
            <h2 className="mt-3 font-display text-2xl font-medium uppercase tracking-wide text-white sm:text-3xl">
              Passer par l&apos;application ?
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm text-white/70">
              La messagerie CLK dans une vraie application de bureau : salons, messages, mentions, sans passer par
              le navigateur.
            </p>
            <a
              href={DESKTOP_APP_URL}
              className="mt-7 inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-medium text-clk-primary transition-colors hover:bg-white/90"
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
          <h2 className="mb-8 text-center font-display text-3xl font-medium uppercase tracking-wide">Galerie</h2>
          <HomeGalleryCarousel images={galleryImages} />
          <div className="mt-6 text-center">
            <Link href="/galerie" className="text-sm font-medium text-foreground-muted transition-colors hover:text-foreground">
              Voir toute la galerie
            </Link>
          </div>
        </section>
      )}

      {/* Journal technique des mises à jour : utile à l'équipe, sans intérêt pour un visiteur. */}
      {isStaff(session) && <ChangelogSection />}

      <section className="border-t border-border py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto flex max-w-xl flex-col items-center text-center">
            <h2 className="font-display text-3xl font-medium uppercase tracking-wide sm:text-4xl">
              Départements
            </h2>
            <p className="mt-2 text-sm text-foreground-muted">
              Six départements jouables, entre forces de l&apos;ordre, secours et coordination.
            </p>
          </div>

          <DepartmentCoinsProvider>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {DEPARTMENTS.map((dept) => {
              return (
                // .group : le survol de la carte fait tourner la pièce 3D (DepartmentCoin).
                <div
                  key={dept.name}
                  className="group flex flex-col items-center rounded-xl border border-border bg-background-elevated p-6 text-center transition-colors hover:border-white/15"
                >
                  {dept.logo ? (
                    <DepartmentCoin logo={dept.logo} alt={`Logo ${dept.name}`} />
                  ) : (
                    <span className="flex h-20 w-20 items-center justify-center rounded-lg bg-white/[0.04]">
                      <dept.icon className="h-[18px] w-[18px] text-foreground-muted" strokeWidth={1.5} />
                    </span>
                  )}
                  <p className="mt-4 flex items-center gap-1.5 text-xs text-foreground-muted">
                    <span className={`h-1.5 w-1.5 rounded-full ${CATEGORY_DOTS[dept.category]}`} />
                    {dept.category}
                  </p>
                  <h3 className="mt-2 font-display text-lg font-medium uppercase tracking-wide">{dept.name}</h3>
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
