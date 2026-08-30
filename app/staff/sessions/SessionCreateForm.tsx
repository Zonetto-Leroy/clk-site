"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, Send } from "lucide-react";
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
  const [values, setValues] = useState<SessionFormValues>(defaultValues);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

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
      setValues(defaultValues());
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2500);
      router.refresh();
    } catch {
      setError("Erreur réseau.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="clk-fade-in @container rounded-2xl border border-border bg-background-elevated p-5">
      <p className="mb-4 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-foreground-muted">
        <CalendarPlus className="h-3.5 w-3.5" /> Nouvelle session
      </p>

      <SessionFormFields values={values} onChange={update} />

      {error && <p className="mt-2 text-xs text-clk-danger">{error}</p>}
      {success && <p className="mt-2 text-xs text-clk-success">Session publiée sur Discord.</p>}

      <button
        onClick={submit}
        disabled={submitting || !values.title.trim()}
        className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-full bg-clk-danger px-4 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:opacity-90 disabled:opacity-50"
      >
        <Send className="h-4 w-4" /> {submitting ? "Publication…" : "Publier sur Discord"}
      </button>
    </div>
  );
}
