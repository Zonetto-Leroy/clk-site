import type { DiscordRawEmbed } from "./discord";

export type ParsedServerStatus = {
  online: boolean | null;
  players: string | null;
  connectCommand: string | null;
  nextRestart: string | null;
  uptime: string | null;
  imageUrl: string | null;
};

function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

/** Retire le formatage Markdown Discord (blocs de code, gras) qui n'a aucun sens hors Discord. */
function stripMarkdown(s: string): string {
  return s.replace(/`+/g, "").replace(/\*\*/g, "").trim();
}

function findField(fields: DiscordRawEmbed["fields"], includes: string): string | null {
  const needle = normalize(includes);
  const value = fields?.find((f) => normalize(f.name).includes(needle))?.value;
  return value ? stripMarkdown(value) : null;
}

/**
 * Extrait des données structurées et propres de l'embed de statut txAdmin posté dans #status,
 * plutôt que d'en reproduire l'apparence — le site affiche ces valeurs dans son propre style.
 */
export function parseStatusEmbed(embed: DiscordRawEmbed | null): ParsedServerStatus {
  if (!embed) {
    return { online: null, players: null, connectCommand: null, nextRestart: null, uptime: null, imageUrl: null };
  }

  const statusValue = findField(embed.fields, "status");

  return {
    online: statusValue ? /\u{1F7E2}/u.test(statusValue) : null,
    players: findField(embed.fields, "joueur"),
    connectCommand: findField(embed.fields, "f8"),
    nextRestart: findField(embed.fields, "restart"),
    uptime: findField(embed.fields, "eveil"),
    imageUrl: embed.image?.url ?? null,
  };
}
