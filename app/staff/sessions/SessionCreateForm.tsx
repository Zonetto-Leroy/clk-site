"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Send } from "lucide-react";
import type { SessionRegion } from "@/lib/sessionRsvp";

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function toFrenchDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}

const REGIONS: { value: SessionRegion; label: string; hint: string }[] = [
  { value: "Sud", label: "Sud", hint: "LAPD + CHP" },
  { value: "Nord", label: "Nord", hint: "LASD + CHP" },
];

export default function SessionCreateForm() {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("Session Roleplay - California Law Keepers");
  const [date, setDate] = useState(todayStr());
  const [heure, setHeure] = useState("");
  const [organisateur, setOrganisateur] = useState("CLK");
  const [serveur, setServeur] = useState("California Law Keepers");
  const [type, setType] = useState("");
  const [region, setRegion] = useState<SessionRegion>("Sud");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/staff/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          date: toFrenchDate(date),
          heure,
          organisateur,
          serveur,
          type,
          region,
          description,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Impossible de publier la session.");
        return;
      }
      setShowForm(false);
      setHeure("");
      setType("");
      setDescription("");
      router.refresh();
    } catch {
      setError("Erreur réseau.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!showForm) {
    return (
      <button
        onClick={() => setShowForm(true)}
        className="clk-fade-in flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium text-foreground-muted transition-all duration-150 hover:border-clk-danger/60 hover:text-foreground"
      >
        <Plus className="h-4 w-4" /> Créer une session
      </button>
    );
  }

  return (
    <div className="clk-fade-in rounded-2xl border border-border bg-background-elevated p-5">
      <label className="block text-sm">
        <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-foreground-muted">
          Titre
        </span>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-clk-danger/60"
        />
      </label>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-foreground-muted">
            Date
          </span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-clk-danger/60"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-foreground-muted">
            Heure
          </span>
          <input
            type="text"
            value={heure}
            onChange={(e) => setHeure(e.target.value)}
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
            value={organisateur}
            onChange={(e) => setOrganisateur(e.target.value)}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-clk-danger/60"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-foreground-muted">
            Serveur
          </span>
          <input
            type="text"
            value={serveur}
            onChange={(e) => setServeur(e.target.value)}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-clk-danger/60"
          />
        </label>
        <label className="text-sm sm:col-span-2">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-foreground-muted">
            Type de session
          </span>
          <input
            type="text"
            value={type}
            onChange={(e) => setType(e.target.value)}
            placeholder="Ex: Patrouille, Formation, Événement…"
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none placeholder:text-foreground-muted focus:border-clk-danger/60"
          />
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
              onClick={() => setRegion(r.value)}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-all duration-150 ${
                region === r.value
                  ? "border-clk-danger/60 bg-clk-danger/10 text-clk-danger"
                  : "border-border text-foreground-muted hover:text-foreground"
              }`}
            >
              {r.label} <span className="text-xs text-foreground-muted">({r.hint})</span>
            </button>
          ))}
        </div>
      </div>

      <label className="mt-3 block text-sm">
        <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-foreground-muted">
          Description (optionnel)
        </span>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none placeholder:text-foreground-muted focus:border-clk-danger/60"
        />
      </label>

      {error && <p className="mt-2 text-xs text-clk-danger">{error}</p>}

      <div className="mt-4 flex gap-2">
        <button
          onClick={submit}
          disabled={submitting || !title.trim()}
          className="flex items-center gap-1.5 rounded-full bg-clk-danger px-4 py-2 text-sm font-semibold text-white transition-all duration-150 hover:opacity-90 disabled:opacity-50"
        >
          <Send className="h-4 w-4" /> {submitting ? "Publication…" : "Publier sur Discord"}
        </button>
        <button
          onClick={() => setShowForm(false)}
          className="rounded-full border border-border px-4 py-2 text-sm font-medium text-foreground-muted transition-colors duration-150 hover:text-foreground"
        >
          Annuler
        </button>
      </div>
    </div>
  );
}
