// Régénère lib/changelog.json depuis l'historique Git à chaque build (voir "prebuild" dans
// package.json) — le changelog public reste à jour tout seul, sans entretien manuel.
const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const LIMIT = 20;

function run() {
  let raw;
  try {
    raw = execSync(`git log --pretty=format:"%h|%ad|%s" --date=short -n ${LIMIT}`, {
      encoding: "utf8",
    });
  } catch {
    console.warn("[generate-changelog] git indisponible, changelog.json inchangé.");
    return;
  }

  const entries = raw
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [hash, date, ...rest] = line.split("|");
      return { hash, date, message: rest.join("|") };
    });

  const outPath = path.join(__dirname, "..", "lib", "changelog.json");
  fs.writeFileSync(outPath, JSON.stringify(entries, null, 2) + "\n");
  console.log(`[generate-changelog] ${entries.length} entrées écrites dans lib/changelog.json`);
}

run();
