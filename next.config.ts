import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Données des ressources staff (data/ressources) : lues au moment de la requête, hors de public/,
  // donc à joindre explicitement aux fonctions serveur qui en ont besoin.
  outputFileTracingIncludes: {
    "/staff/ressources/**": ["./data/ressources/**/*"],
    "/api/staff/ressources/**": ["./data/ressources/**/*"],
  },
};

export default nextConfig;
