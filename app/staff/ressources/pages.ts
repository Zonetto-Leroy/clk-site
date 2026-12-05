/**
 * Pages de la catégorie « Ressources » du staff (listes de référence du serveur).
 * Ajouter une ressource : créer son dossier app/staff/ressources/<nom>/page.tsx, puis l'inscrire
 * ici ; elle apparaît alors dans le menu staff, la page d'accueil et les onglets de la catégorie.
 * L'accès staff et le noindex sont appliqués par app/staff/ressources/layout.tsx.
 */
export type RessourcePage = { href: string; label: string; description: string; icon: "car" };

export const RESSOURCES: RessourcePage[] = [
  {
    href: "/staff/ressources/vehicules",
    label: "Véhicules",
    description: "Modèles à faire apparaître, service et garage de chaque véhicule du serveur.",
    icon: "car",
  },
];
