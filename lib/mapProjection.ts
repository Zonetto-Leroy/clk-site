import { WORLD_BOUNDS } from "./worldBounds";

/**
 * Projection coordonnées jeu (GTA V, monde réel) -> espace SVG de la carte stylisée
 * /dispatcher. Transformation affine simple calée sur WORLD_BOUNDS, viewBox 1000x1500
 * (ratio 2:3, proche du ratio largeur/hauteur du monde jouable 8000x12000).
 *
 * Vérifiée à la main sur 3 repères réels du projet (Mission Row PD, Pillbox Hospital, LSIA
 * — voir clk-carplay/config.lua et clk-case/config.lua) : les trois tombent bien dans le
 * cluster "Sud" de la carte stylisée (lib/dispatchZones.ts), LSIA à l'ouest/sud-ouest de
 * Mission Row comme dans le jeu.
 */
export const MAP_VIEWBOX = { width: 1000, height: 1500 };

export function worldToSvg(x: number, y: number): { x: number; y: number } {
  const { xMin, xMax, yMin, yMax } = WORLD_BOUNDS;
  const svgX = ((x - xMin) / (xMax - xMin)) * MAP_VIEWBOX.width;
  const svgY = MAP_VIEWBOX.height - ((y - yMin) / (yMax - yMin)) * MAP_VIEWBOX.height; // nord = haut
  return { x: svgX, y: svgY };
}
