export type ParsedSession = {
  fields: Array<{ label: string; value: string }>;
  description: string;
};

/**
 * L'embed Discord de session tasse tout dans une description markdown
 * (ex: "📅 **Date** : 12/08/2026"). On en extrait des champs structurés
 * pour un affichage propre au style du site plutôt que de reproduire le markdown brut.
 */
export function parseSessionDescription(raw: string): ParsedSession {
  const fields: ParsedSession["fields"] = [];
  const rest: string[] = [];

  for (const line of raw.split("\n")) {
    const match = line.match(/^[^\w]*\*\*([^*]+)\*\*\s*:\s*(.+)$/u);
    if (match) {
      fields.push({ label: match[1].trim(), value: match[2].trim() });
    } else if (!/^cliquez sur/i.test(line.trim())) {
      rest.push(line);
    }
  }

  return { fields, description: rest.join("\n").trim() };
}
