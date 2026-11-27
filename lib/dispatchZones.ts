import { PATROL_SECTORS, type SectorGroup } from "./sectors";

/**
 * Disposition stylisée (pas géographiquement exacte) des zones de lib/sectors.ts dans le
 * viewBox 1000x1500 de la carte /dispatcher — le groupe "Nord" (désert/montagnes) occupe le
 * haut de la carte, "Sud" (agglomération) le bas, cohérent avec la projection monde->SVG de
 * lib/mapProjection.ts (nord du monde = haut de l'écran).
 */
export type ZoneRect = { x: number; y: number; width: number; height: number };

export const ZONE_RECTS: Record<string, ZoneRect> = {
  // Nord
  Malibu: { x: 40, y: 60, width: 240, height: 240 },
  "Santa Clarita": { x: 320, y: 60, width: 280, height: 240 },
  "Antelope Valley (Lancaster / Palmdale)": { x: 640, y: 60, width: 320, height: 240 },
  "Désert de Mojave": { x: 640, y: 340, width: 320, height: 260 },
  "Angeles National Forest": { x: 40, y: 340, width: 560, height: 520 },

  // Sud
  "Bel-Air": { x: 40, y: 900, width: 220, height: 160 },
  "Beverly Hills": { x: 280, y: 900, width: 220, height: 160 },
  Hollywood: { x: 520, y: 900, width: 220, height: 160 },
  "West Hollywood": { x: 760, y: 900, width: 200, height: 160 },
  "Santa Monica": { x: 40, y: 1080, width: 220, height: 160 },
  Venice: { x: 280, y: 1080, width: 220, height: 160 },
  "Downtown Los Angeles (DTLA)": { x: 520, y: 1080, width: 220, height: 160 },
  Koreatown: { x: 760, y: 1080, width: 200, height: 160 },
  "Boyle Heights": { x: 40, y: 1260, width: 280, height: 180 },
  Watts: { x: 340, y: 1260, width: 300, height: 180 },
  Compton: { x: 660, y: 1260, width: 300, height: 180 },
};

// Couleurs pensées pour le fond sombre du terminal MDT (seul endroit où la carte est affichée).
export const ZONE_GROUP_COLOR: Record<SectorGroup, string> = {
  Sud: "#5b8def",
  Nord: "#3fcf8e",
};

export const ZONES = PATROL_SECTORS.map((s) => ({ ...s, rect: ZONE_RECTS[s.name] })).filter(
  (z): z is (typeof PATROL_SECTORS)[number] & { rect: ZoneRect } => Boolean(z.rect)
);
