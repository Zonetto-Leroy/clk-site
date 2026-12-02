import Hero3D from "./Hero3D";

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
        <h1 className="font-display text-4xl font-bold uppercase tracking-wide text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)] sm:text-6xl lg:max-w-xl lg:text-7xl lg:leading-[0.95]">
          California Law Keepers
        </h1>
        <p className="mt-4 max-w-md text-sm text-white/75 drop-shadow sm:text-base">
          Serveur FiveM RP sérieux, à Los Angeles : police, secours et dispatch, du comté à la ville.
        </p>
        <span className="mt-6 inline-block bg-clk-danger px-6 py-2 font-display text-sm font-semibold uppercase tracking-[0.2em] text-white shadow-lg sm:text-base">
          Plus qu&apos;une passion
        </span>
      </div>

      <div className="absolute bottom-6 left-6 h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-white/80 shadow-lg sm:h-24 sm:w-24">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/ca-flag.gif" alt="Drapeau de Californie" className="h-full w-full object-cover" />
      </div>
    </div>
  );
}
