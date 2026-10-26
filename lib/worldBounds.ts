/**
 * Bornes approximatives du monde jouable GTA V (Los Santos + Blaine County), utilisées comme
 * référentiel commun par la grille postale (lib/postalGrid.ts) et la projection carte
 * (lib/mapProjection.ts) — une seule source de vérité pour la correspondance coordonnées↔pixels.
 */
export const WORLD_BOUNDS = { xMin: -4000, xMax: 4000, yMin: -4000, yMax: 8000 };
