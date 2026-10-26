"use client";

import type { SessionRegion } from "@/lib/sessionRsvp";
import { sectorsByGroup } from "@/lib/sectors";

const REGIONS: { value: SessionRegion; label: string; hint: string }[] = [
  { value: "Sud", label: "Sud", hint: "LAPD + CHP" },
  { value: "Nord", label: "Nord", hint: "LASD + CHP" },
];

const TYPE_PRESETS = ["Patrouille", "Académie", "Événement"];

export type SessionFormValues = {
  title: string;
  /** Format ISO ("AAAA-MM-JJ"), tel qu'attendu par un <input type="date">. */
  date: string;
  heure: string;
  organisateur: string;
  serveur: string;
  type: string;
  region: SessionRegion;
  secteurs: string[];
  description: string;
};

/** Champs partagés entre la création (SessionCreateForm) et l'édition (SessionHistoryItem) d'une session. */
export default function SessionFormFields({
  values,
  onChange,
}: {
  values: SessionFormValues;
  onChange: (patch: Partial<SessionFormValues>) => void;
}) {
  const toggleSecteur = (name: string) => {
    onChange({
      secteurs: values.secteurs.includes(name)
        ? values.secteurs.filter((s) => s !== name)
        : [...values.secteurs, name],
    });
  };

  return (
    <>
      <label className="block text-sm">
        <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-foreground-muted">
          Titre
        </span>
        <input
          type="text"
          value={values.title}
          onChange={(e) => onChange({ title: e.target.value })}
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-clk-danger/60"
        />
      </label>

      <div className="mt-3 grid gap-3 @sm:grid-cols-2">
        <label className="text-sm">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-foreground-muted">
            Date
          </span>
          <input
            type="date"
            value={values.date}
            onChange={(e) => onChange({ date: e.target.value })}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-clk-danger/60"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-foreground-muted">
            Heure
          </span>
          <input
            type="text"
            value={values.heure}
            onChange={(e) => onChange({ heure: e.target.value })}
            placeholder="Ex: 20h → 00h"
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none placeholder:text-foreground-muted focus:border-clk-danger/60"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-foreground-muted">
            Organisateur
          </span>
          <input
            type="text"
            value={values.organisateur}
            onChange={(e) => onChange({ organisateur: e.target.value })}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-clk-danger/60"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-foreground-muted">
            Serveur
          </span>
          <input
            type="text"
            value={values.serveur}
            onChange={(e) => onChange({ serveur: e.target.value })}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-clk-danger/60"
          />
        </label>
        <label className="text-sm @sm:col-span-2">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-foreground-muted">
            Type de session
          </span>
          <input
            type="text"
            value={values.type}
            onChange={(e) => onChange({ type: e.target.value })}
            placeholder="Ex: Patrouille, Formation, Événement…"
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none placeholder:text-foreground-muted focus:border-clk-danger/60"
          />
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {TYPE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onChange({ type: preset })}
                className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-all duration-150 ${
                  values.type === preset
                    ? "border-clk-danger/60 bg-clk-danger/10 text-clk-danger"
                    : "border-border text-foreground-muted hover:text-foreground"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-foreground-muted">
            Choisir « Académie » fait apparaître la session dans l&apos;onglet Académie (vote
            Formateur/Assistant/Participant) au lieu des Sessions RP.
          </p>
        </label>
      </div>

      <div className="mt-3">
        <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-foreground-muted">
          Région (détermine les départements LEO proposés aux participants)
        </span>
        <div className="flex gap-2">
          {REGIONS.map((r) => (
            <button
              key={r.value}
              type="button"
              onClick={() => onChange({ region: r.value })}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-all duration-150 ${
                values.region === r.value
                  ? "border-clk-danger/60 bg-clk-danger/10 text-clk-danger"
                  : "border-border text-foreground-muted hover:text-foreground"
              }`}
            >
              {r.label} <span className="text-xs text-foreground-muted">({r.hint})</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3">
        <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-foreground-muted">
          Secteurs de patrouille annoncés {values.secteurs.length > 0 && `(${values.secteurs.length})`}
        </span>
        <div className="grid gap-3 @lg:grid-cols-2">
          {(["Sud", "Nord"] as const).map((group) => (
            <div key={group} className="rounded-lg border border-border p-3">
              <div className="mb-2 text-xs font-semibold text-foreground-muted">
                {group === "Sud" ? "Sud — Ville de Los Angeles" : "Nord — Comté de Los Angeles"}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {sectorsByGroup(group).map((sector) => {
                  const active = values.secteurs.includes(sector.name);
                  return (
                    <button
                      key={sector.name}
                      type="button"
                      onClick={() => toggleSecteur(sector.name)}
                      aria-pressed={active}
                      className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-all duration-150 ${
                        active
                          ? "border-clk-danger/60 bg-clk-danger/10 text-clk-danger"
                          : "border-border text-foreground-muted hover:text-foreground"
                      }`}
                    >
                      {sector.name}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <label className="mt-3 block text-sm">
        <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-foreground-muted">
          Description (optionnel)
        </span>
        <textarea
          value={values.description}
          onChange={(e) => onChange({ description: e.target.value })}
          rows={3}
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none placeholder:text-foreground-muted focus:border-clk-danger/60"
        />
      </label>
    </>
  );
}
