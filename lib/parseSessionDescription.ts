export type ParsedSession = {
  fields: Array<{ label: string; value: string }>;
  description: string;
};

/**
 * L'embed Discord de session tasse tout dans une description markdown. Le bot met le ":"
 * tantôt dans le gras ("📅 **Date :** 12/08/2026"), tantôt après ("**Date**: 12/08/2026") —
 * la regex accepte les deux formes. On en extrait des champs structurés pour un affichage
 * propre au style du site plutôt que de reproduire le markdown brut.
 */
export function parseSessionDescription(raw: string): ParsedSession {
  const fields: ParsedSession["fields"] = [];
  const rest: string[] = [];

  for (const line of raw.split("\n")) {
    const match = line.match(/^[^\w]*\*\*([^*:]+?)\s*:?\s*\*\*\s*:?\s*(.+)$/u);
    if (match) {
      fields.push({ label: match[1].trim(), value: match[2].trim() });
    } else if (!/^cliquez sur/i.test(line.trim())) {
      rest.push(line);
    }
  }

  return { fields, description: rest.join("\n").trim() };
}

/**
 * Construit la description markdown envoyée à Discord depuis un formulaire de création de
 * session — l'inverse de parseSessionDescription, dans le même format ("🗓️ **Date :** ...").
 */
export function buildSessionDescription(
  fields: Array<{ label: string; icon: string; value: string }>,
  extra?: string
): string {
  const lines = fields
    .filter((f) => f.value.trim())
    .map((f) => `${f.icon} **${f.label} :** ${f.value.trim()}`);

  if (extra?.trim()) {
    if (lines.length) lines.push("");
    lines.push(`📝 ${extra.trim()}`);
  }

  return lines.join("\n");
}
