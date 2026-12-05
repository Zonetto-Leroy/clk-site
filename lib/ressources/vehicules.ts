import { promises as fs } from "fs";
import path from "path";

/**
 * Liste des véhicules du serveur (page staff /staff/ressources/vehicules).
 *
 * Données statiques, hors de public/ : rien n'est accessible sans compte staff.
 *   data/ressources/vehicules.json             liste générée par l'outil de scan du serveur
 *                                              (à remplacer tel quel à chaque mise à jour)
 *   data/ressources/vehicules/images/*.png     captures en jeu, nommées comme le champ `image`
 *   data/ressources/vehicules/photos/*.jpg     photos réelles (Wikimedia Commons), voir
 *   data/ressources/vehicules/photos.json      scripts/photos-vehicules.mjs
 * Ce module ne sert que côté serveur (lecture de fichiers).
 */

export type Vehicule = {
  modele: string;
  nom: string;
  marque: string;
  type: string;
  classe: string;
  service: string;
  garages: string;
  pack: string;
  dossier: string;
  image: string;
  notes: string;
  /** GTA remplacés seulement : « Modèle 3D remplacé » ou « Réglages seulement… ». */
  remplacement?: string;
};

export type GarageIntrouvable = { garage: string; section: string; nom: string; modele: string };

export type VehiculesData = {
  genere_le: string;
  total_ajouts: number;
  total_gta_remplaces: number;
  ajouts: Vehicule[];
  gta_remplaces: Vehicule[];
  garages_modeles_introuvables: GarageIntrouvable[];
};

/** Photo réelle d'un véhicule, avec ce qu'il faut pour créditer son auteur (licence libre). */
export type VehiculePhoto = {
  fichier: string;
  titre: string;
  auteur: string;
  licence: string;
  source: string;
};

const DATA_DIR = path.join(process.cwd(), "data", "ressources");
export const VEHICULES_DIR = path.join(DATA_DIR, "vehicules");

const text = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));

function normalize(raw: Record<string, unknown>): Vehicule {
  const v: Vehicule = {
    modele: text(raw.modele),
    nom: text(raw.nom),
    marque: text(raw.marque),
    type: text(raw.type),
    classe: text(raw.classe),
    service: text(raw.service),
    garages: text(raw.garages),
    pack: text(raw.pack),
    dossier: text(raw.dossier),
    image: text(raw.image),
    notes: text(raw.notes),
  };
  if (raw.remplacement !== undefined) v.remplacement = text(raw.remplacement);
  return v;
}

/** Lit vehicules.json ; null si le fichier est absent ou illisible. */
export async function loadVehicules(): Promise<VehiculesData | null> {
  try {
    const raw = JSON.parse(await fs.readFile(path.join(DATA_DIR, "vehicules.json"), "utf8"));
    const list = (key: string) => (Array.isArray(raw[key]) ? raw[key] : []);
    return {
      genere_le: text(raw.genere_le),
      total_ajouts: Number(raw.total_ajouts) || list("ajouts").length,
      total_gta_remplaces: Number(raw.total_gta_remplaces) || list("gta_remplaces").length,
      ajouts: list("ajouts").map(normalize),
      gta_remplaces: list("gta_remplaces").map(normalize),
      garages_modeles_introuvables: list("garages_modeles_introuvables").map((g: Record<string, unknown>) => ({
        garage: text(g.garage),
        section: text(g.section),
        nom: text(g.nom),
        modele: text(g.modele),
      })),
    };
  } catch {
    return null;
  }
}

/** Noms des captures en jeu réellement présentes (une image manquante n'est pas affichée). */
export async function availableImages(): Promise<string[]> {
  try {
    return (await fs.readdir(path.join(VEHICULES_DIR, "images"))).filter((f) => /\.(png|jpe?g|webp)$/i.test(f));
  } catch {
    return [];
  }
}

/** Photos réelles par modèle (photos.json produit par scripts/photos-vehicules.mjs). */
export async function loadPhotos(): Promise<Record<string, VehiculePhoto>> {
  try {
    const raw = JSON.parse(await fs.readFile(path.join(VEHICULES_DIR, "photos.json"), "utf8"));
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}
