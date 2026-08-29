export type SectorGroup = "Sud" | "Nord";

export type PatrolSector = {
  name: string;
  group: SectorGroup;
};

/**
 * Secteurs de patrouille — vrais noms de quartiers/zones de Los Angeles (pas les noms
 * fictifs de Los Santos). Sud = Ville de Los Angeles (LAPD) ; Nord = Comté (LASD),
 * cohérent avec le découpage régional existant (REGION_DEPARTMENTS dans sessionRsvp.ts).
 */
export const PATROL_SECTORS: PatrolSector[] = [
  { name: "Downtown Los Angeles (DTLA)", group: "Sud" },
  { name: "Hollywood", group: "Sud" },
  { name: "West Hollywood", group: "Sud" },
  { name: "Beverly Hills", group: "Sud" },
  { name: "Bel-Air", group: "Sud" },
  { name: "Koreatown", group: "Sud" },
  { name: "Venice", group: "Sud" },
  { name: "Santa Monica", group: "Sud" },
  { name: "Boyle Heights", group: "Sud" },
  { name: "Watts", group: "Sud" },
  { name: "Compton", group: "Sud" },
  { name: "Malibu", group: "Nord" },
  { name: "Santa Clarita", group: "Nord" },
  { name: "Antelope Valley (Lancaster / Palmdale)", group: "Nord" },
  { name: "Désert de Mojave", group: "Nord" },
  { name: "Angeles National Forest", group: "Nord" },
];

export const SECTOR_NAMES: string[] = PATROL_SECTORS.map((s) => s.name);

export function isValidSector(name: string): boolean {
  return SECTOR_NAMES.includes(name);
}

export function sectorsByGroup(group: SectorGroup): PatrolSector[] {
  return PATROL_SECTORS.filter((s) => s.group === group);
}
