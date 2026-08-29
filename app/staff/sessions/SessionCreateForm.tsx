"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Send } from "lucide-react";
import { toIsoDateInput, isoDateToFrench } from "@/lib/sessionDate";
import SessionFormFields, { type SessionFormValues } from "./SessionFormFields";

function defaultValues(): SessionFormValues {
  return {
    title: "Session Roleplay - California Law Keepers",
    date: toIsoDateInput(new Date()),
    heure: "",
    organisateur: "CLK",
    serveur: "California Law Keepers",
    type: "",
    region: "Sud",
    secteurs: [],
    description: "",
  };
}

export default function SessionCreateForm() {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [values, setValues] = useState<SessionFormValues>(defaultValues);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update = (patch: Partial<SessionFormValues>) => setValues((v) => ({ ...v, ...patch }));

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/staff/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, date: isoDateToFrench(values.date) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Impossible de publier la session.");
        return;
      }
      setShowForm(false);
      setValues(defaultValues());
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
      <SessionFormFields values={values} onChange={update} />

      {error && <p className="mt-2 text-xs text-clk-danger">{error}</p>}

      <div className="mt-4 flex gap-2">
        <button
          onClick={submit}
          disabled={submitting || !values.title.trim()}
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
