/**
 * Fond du hero — image fixe (background-attachment: fixed) qui reste figée
 * pendant le scroll de la section, plutôt que de défiler avec le contenu.
 */
export default function HeroVideo() {
  return (
    <div
      className="absolute inset-0 bg-fixed bg-cover bg-center"
      style={{ backgroundImage: "url(/hero-poster.jpg)" }}
    >
      {/* Vignette : sombre en haut/bas pour le badge et les boutons, plus clair au centre pour laisser voir l'image */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/15 to-black/85" />
    </div>
  );
}
