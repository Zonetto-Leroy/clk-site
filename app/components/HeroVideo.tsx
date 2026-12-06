import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Hero3D from "./Hero3D";

const DISCORD_INVITE_URL = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL || "#";

/**
 * Fond du hero — scène 3D (Hero3D) par-dessus une image fixe (background-attachment: fixed),
 * qui reste le fond tant que la 3D charge et pour les navigateurs sans WebGL.
 */
export default function HeroVideo() {
  return (
    <div
      className="absolute inset-0 bg-fixed bg-cover bg-center"
      style={{ backgroundImage: "url(/hero-us-flag.jpg)" }}
    >
      <Hero3D />

      {/* Vignettes : assombrit derrière le titre (à gauche sur grand écran) et fond vers la page en bas.
          pointer-events-none : la souris passe au travers jusqu'à la carte 3D. */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-background/90 lg:bg-gradient-to-r lg:from-black/60 lg:via-black/10 lg:to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-background" />

      <div className="pointer-events-none absolute inset-0 mx-auto flex max-w-6xl flex-col items-center justify-center px-4 text-center sm:px-6 lg:items-start lg:text-left">
        <p className="font-display text-sm uppercase tracking-wide text-white/70">Plus qu&apos;une passion</p>
        <h1 className="mt-3 font-display text-4xl font-medium uppercase tracking-wide text-white sm:text-6xl lg:max-w-xl lg:text-7xl lg:leading-[0.95]">
          California Law Keepers
        </h1>
        <p className="mt-4 max-w-md text-sm text-white/75 sm:text-base">
          Serveur FiveM RP sérieux, à Los Angeles : police, secours et dispatch, du comté à la ville.
        </p>
        {/* pointer-events-auto : le reste du bloc laisse passer la souris jusqu'à la carte 3D. */}
        <div className="pointer-events-auto mt-8 flex flex-wrap items-center justify-center gap-4 lg:justify-start">
          <a
            href={DISCORD_INVITE_URL}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg bg-clk-action px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#bb3339]"
          >
            Rejoindre le Discord
          </a>
          <Link href="/candidater" className="inline-flex items-center gap-1.5 text-sm font-medium text-white/80 transition-colors hover:text-white">
            Candidater <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
