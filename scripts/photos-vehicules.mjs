// Photos réelles des véhicules (page staff Ressources > Véhicules), prises sur Wikimedia Commons.
//
//   node scripts/photos-vehicules.mjs            ajoute les photos manquantes
//   node scripts/photos-vehicules.mjs --refaire  recherche à nouveau toutes les photos
//
// Pour chaque véhicule d'une vraie marque (les marques inventées de GTA sont ignorées), le script
// cherche une photo sous licence libre dont le titre contient bien le modèle, la télécharge en
// 720 px dans data/ressources/vehicules/photos/ et note l'auteur, la licence et la source dans
// photos.json (crédit affiché sous la photo). Sans photo assez sûre, le véhicule reste sans photo.
//
// Corrections à la main : data/ressources/vehicules/photos-choix.json
//   { "modele": "File:Nom exact sur Commons.jpg" }  impose cette photo
//   { "modele": false }                             aucune photo pour ce véhicule

import { promises as fs } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA = path.join(ROOT, "data", "ressources");
const DIR = path.join(DATA, "vehicules");
const PHOTOS_DIR = path.join(DIR, "photos");
const PHOTOS_JSON = path.join(DIR, "photos.json");
const CHOIX_JSON = path.join(DIR, "photos-choix.json");

const API = "https://commons.wikimedia.org/w/api.php";
// Wikimedia demande un User-Agent qui identifie l'outil.
const HEADERS = { "User-Agent": "CLK-Site-Ressources/1.0 (https://clk-site.vercel.app; photos de vehicules pour l'equipe)" };
const WIDTH = 720;
const PAUSE_MS = 400;

// Marques inventées par GTA (ou d'autres jeux) : aucune photo réelle possible.
const FICTIONAL = new Set(["Dinka", "Buckingham", "Brute", "Bravado", "JoBuilt", "MTL", "Lucis"]);
const FREE_LICENSE = /^(cc[ -]by|cc[ -]zero|cc0|public domain|pd|attribution|gfdl|no restrictions)/i;
// Titres de fichiers qui montrent autre chose que le véhicule entier.
const BAD_TITLE = /(logo|emblem|badge|interior|interieur|engine|moteur|dashboard|cockpit|steering|wheel|rim|seat|detail|model car|toy|lego|hot wheels|diecast|miniauto|scale model|1[ :]dd|drawing|blueprint|outlet|charging|concept|mule|prototype|tulip|flower)/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// sharp (installé avec Next) recompresse chaque photo en JPEG léger ; sans lui, on garde l'original.
let sharp = null;
try {
  sharp = (await import("sharp")).default;
} catch {
  console.warn("sharp indisponible : photos enregistrées sans recompression.");
}

async function compress(buffer) {
  if (!sharp) return buffer;
  return sharp(buffer).resize({ width: WIDTH, withoutEnlargement: true }).flatten({ background: "#0b1120" }).jpeg({ quality: 78, mozjpeg: true }).toBuffer();
}
const fold = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const stripHtml = (s) => (s || "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();

async function readJson(file, fallback) {
  try {
    return JSON.parse(await fs.readFile(file, "utf8"));
  } catch {
    return fallback;
  }
}

/** Mots du modèle qui doivent apparaître dans le titre de la photo (hors marque et années). */
function modelTokens(v) {
  const brand = new Set(fold(v.marque).split(/[\s-]+/));
  return fold(v.nom)
    .replace(/[()]/g, " ")
    .split(/[\s/-]+/)
    .filter((t) => t.length >= 2 && !/^(19|20)\d\d$/.test(t) && !brand.has(t) && !["edition", "the", "de", "and"].includes(t));
}

async function commons(params) {
  const url = `${API}?${new URLSearchParams({ format: "json", origin: "*", ...params })}`;
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`Commons ${res.status}`);
  return res.json();
}

function toPhoto(page) {
  const info = page.imageinfo?.[0];
  if (!info?.thumburl || !/image\/(jpeg|png)/.test(info.mime)) return null;
  const meta = info.extmetadata || {};
  const licence = stripHtml(meta.LicenseShortName?.value);
  if (!FREE_LICENSE.test(licence)) return null;
  return {
    titre: page.title.replace(/^File:/, ""),
    auteur: stripHtml(meta.Artist?.value) || "Auteur inconnu",
    licence,
    source: info.descriptionurl,
    thumb: info.thumburl,
    mime: info.mime,
  };
}

const IMAGE_PROPS = { prop: "imageinfo", iiprop: "url|mime|extmetadata", iiurlwidth: String(WIDTH) };

async function findPhoto(v, forced) {
  if (forced) {
    const data = await commons({ action: "query", titles: forced, ...IMAGE_PROPS });
    const page = Object.values(data.query?.pages || {})[0];
    return page ? toPhoto(page) : null;
  }
  const tokens = modelTokens(v);
  if (!tokens.length) return null;
  const query = fold(v.nom).includes(fold(v.marque).split(" ")[0]) ? v.nom : `${v.marque} ${v.nom}`;
  const data = await commons({
    action: "query",
    generator: "search",
    gsrnamespace: "6",
    gsrsearch: `${query.replace(/[()]/g, " ")} filetype:bitmap`,
    gsrlimit: "10",
    ...IMAGE_PROPS,
  });
  const pages = Object.values(data.query?.pages || {}).sort((a, b) => a.index - b.index);
  for (const page of pages) {
    const title = fold(page.title);
    if (BAD_TITLE.test(title)) continue;
    // Le titre doit contenir la marque et au moins un mot du modèle.
    if (!title.includes(fold(v.marque).split(" ")[0])) continue;
    if (!tokens.some((t) => title.includes(t))) continue;
    const photo = toPhoto(page);
    if (photo) return photo;
  }
  return null;
}

async function main() {
  const redo = process.argv.includes("--refaire");
  const data = await readJson(path.join(DATA, "vehicules.json"), null);
  if (!data) throw new Error("data/ressources/vehicules.json introuvable");
  const choix = await readJson(CHOIX_JSON, {});
  const photos = redo ? {} : await readJson(PHOTOS_JSON, {});
  await fs.mkdir(PHOTOS_DIR, { recursive: true });

  // Photos retirées à la main (false dans photos-choix.json) : fichier et crédit supprimés.
  for (const [modele, value] of Object.entries(choix)) {
    if (value !== false || !photos[modele]) continue;
    await fs.rm(path.join(PHOTOS_DIR, photos[modele].fichier), { force: true });
    delete photos[modele];
  }

  const vehicules = [...data.ajouts, ...data.gta_remplaces].filter(
    (v) => v.marque && !FICTIONAL.has(v.marque) && v.nom && v.nom !== v.modele && choix[v.modele] !== false
  );
  let added = 0;
  const missing = [];

  for (const v of vehicules) {
    if (photos[v.modele] && !choix[v.modele]) continue;
    try {
      const photo = await findPhoto(v, choix[v.modele]);
      await sleep(PAUSE_MS);
      if (!photo) {
        missing.push(`${v.modele} (${v.nom})`);
        continue;
      }
      const ext = sharp || photo.mime !== "image/png" ? "jpg" : "png";
      const fichier = `${v.modele.replace(/[^\w.-]/g, "_")}.${ext}`;
      const img = await fetch(photo.thumb, { headers: HEADERS });
      if (!img.ok) throw new Error(`image ${img.status}`);
      await fs.writeFile(path.join(PHOTOS_DIR, fichier), await compress(Buffer.from(await img.arrayBuffer())));
      photos[v.modele] = { fichier, titre: photo.titre, auteur: photo.auteur, licence: photo.licence, source: photo.source };
      added++;
      console.log(`✓ ${v.modele} ← ${photo.titre}`);
      await sleep(PAUSE_MS);
    } catch (err) {
      console.warn(`! ${v.modele} : ${err.message}`);
      missing.push(`${v.modele} (${v.nom})`);
    }
  }

  const sorted = Object.fromEntries(Object.entries(photos).sort(([a], [b]) => a.localeCompare(b)));
  await fs.writeFile(PHOTOS_JSON, JSON.stringify(sorted, null, 2) + "\n");
  console.log(`\n${added} photo(s) ajoutée(s), ${Object.keys(sorted).length} au total.`);
  if (missing.length) console.log(`Sans photo sûre (${missing.length}) :\n  ${missing.join("\n  ")}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
