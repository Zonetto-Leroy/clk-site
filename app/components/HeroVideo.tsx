/**
 * Fond vidéo du hero. Attend un fichier "public/hero.mp4" (+ idéalement
 * "public/hero.webm" pour la compatibilité, et "public/hero-poster.jpg" comme
 * image affichée avant que la vidéo ne charge). Tant que ces fichiers n'existent
 * pas, la vidéo reste simplement invisible et le fond sombre du site s'affiche —
 * rien ne casse visuellement.
 */
export default function HeroVideo() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      <video
        className="h-full w-full object-cover"
        autoPlay
        muted
        loop
        playsInline
        poster="/hero-poster.jpg"
      >
        <source src="/hero.webm" type="video/webm" />
        <source src="/hero.mp4" type="video/mp4" />
      </video>
      {/* Vignette : sombre en haut/bas pour le badge et les boutons, plus clair au centre pour laisser voir la vidéo */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/15 to-black/85" />
    </div>
  );
}
