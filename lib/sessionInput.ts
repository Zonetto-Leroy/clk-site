import type { SessionRegion } from "./sessionRsvp";
import { isValidSector } from "./sectors";

const VALID_REGIONS: SessionRegion[] = ["Nord", "Sud"];

export type ParsedSessionInput = {
  title: string;
  date: string;
  heure: string;
  organisateur: string;
  serveur: string;
  type: string;
  region: SessionRegion;
  secteurs: string[];
  description: string;
};

/** Valide et normalise le corps de requête envoyé par SessionFormFields (création ou édition). */
export function parseSessionInput(
  body: unknown
): { ok: true; data: ParsedSessionInput } | { ok: false; error: string } {
  const b = (body ?? {}) as Record<string, unknown>;
  const title = String(b.title ?? "").trim();
  const date = String(b.date ?? "").trim();
  if (!title || !date) {
    return { ok: false, error: "Le titre et la date sont obligatoires" };
  }
  if (!VALID_REGIONS.includes(b.region as SessionRegion)) {
    return { ok: false, error: "Région requise (Nord ou Sud)" };
  }

  const secteurs: string[] = Array.isArray(b.secteurs)
    ? [...new Set<string>((b.secteurs as unknown[]).map((s) => String(s)))].filter(isValidSector)
    : [];

  return {
    ok: true,
    data: {
      title,
      date,
      heure: String(b.heure ?? ""),
      organisateur: String(b.organisateur ?? ""),
      serveur: String(b.serveur ?? ""),
      type: String(b.type ?? ""),
      region: b.region as SessionRegion,
      secteurs,
      description: String(b.description ?? ""),
    },
  };
}
