/**
 * Fond du hero — image fixe (background-attachment: fixed) qui reste figée
 * pendant le scroll de la section, plutôt que de défiler avec le contenu.
 */
export default function HeroVideo() {
  return (
    <div
      className="absolute inset-0 bg-fixed bg-cover bg-center"
      style={{ backgroundImage: "url(/hero-us-flag.jpg)" }}
    >
      {/* Vignette : sombre en haut/bas pour le badge et les boutons, plus clair au centre pour laisser voir l'image */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/15 to-black/85" />

      <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
        <h1 className="font-display text-4xl font-bold uppercase tracking-wide text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)] sm:text-6xl">
          California Law Keepers
        </h1>
        <span className="mt-5 inline-block bg-clk-danger px-6 py-2 font-display text-sm font-semibold uppercase tracking-[0.2em] text-white shadow-lg sm:text-base">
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
