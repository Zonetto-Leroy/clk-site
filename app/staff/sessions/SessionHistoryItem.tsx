"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Send, Check, X } from "lucide-react";
import type { SiteSession } from "@/lib/sessions";
import { frenchDateToIsoInput, isoDateToFrench } from "@/lib/sessionDate";
import DeleteSessionButton from "@/app/components/DeleteSessionButton";
import SessionFormFields, { type SessionFormValues } from "./SessionFormFields";

function toFormValues(session: SiteSession): SessionFormValues {
  return {
    title: session.title,
    date: frenchDateToIsoInput(session.date),
    heure: session.heure,
    organisateur: session.organisateur,
    serveur: session.serveur,
    type: session.type,
    region: session.region,
    secteurs: session.secteurs,
    description: session.description,
  };
}

export default function SessionHistoryItem({
  session,
  present,
  absent,
  isPast,
}: {
  session: SiteSession;
  present: number;
  absent: number;
  isPast: boolean;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [values, setValues] = useState<SessionFormValues>(() => toFormValues(session));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update = (patch: Partial<SessionFormValues>) => setValues((v) => ({ ...v, ...patch }));

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/staff/sessions/${session.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, date: isoDateToFrench(values.date) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Impossible de modifier la session.");
        return;
      }
      setEditing(false);
      router.refresh();
    } catch {
      setError("Erreur réseau.");
    } finally {
      setSubmitting(false);
    }
  };

  if (editing) {
    return (
      <div className="clk-fade-in @container rounded-xl border border-clk-primary/40 bg-background-elevated p-4">
        <SessionFormFields values={values} onChange={update} />

        {error && <p className="mt-2 text-xs text-clk-danger">{error}</p>}

        <div className="mt-4 flex gap-2">
          <button
            onClick={submit}
            disabled={submitting || !values.title.trim()}
            className="flex items-center gap-1.5 rounded-full bg-clk-danger px-4 py-2 text-sm font-semibold text-white transition-all duration-150 hover:opacity-90 disabled:opacity-50"
          >
            <Send className="h-4 w-4" /> {submitting ? "Enregistrement…" : "Enregistrer"}
          </button>
          <button
            onClick={() => {
              setValues(toFormValues(session));
              setError(null);
              setEditing(false);
            }}
            className="rounded-full border border-border px-4 py-2 text-sm font-medium text-foreground-muted transition-colors duration-150 hover:text-foreground"
          >
            Annuler
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background-elevated px-4 py-3.5 transition-colors duration-150 hover:border-clk-primary/40">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
              isPast ? "bg-border text-foreground-muted" : "bg-clk-success/10 text-clk-success"
            }`}
          >
            {isPast ? "Terminée" : "À venir"}
          </span>
          <span className="truncate text-sm font-semibold">{session.title}</span>
        </div>
        <div className="mt-1 text-xs text-foreground-muted">
          {session.date}
          {session.type && ` · ${session.type}`}
          {session.region && ` · ${session.region}`}
          {session.secteurs.length > 0 &&
            ` · ${session.secteurs.length} secteur${session.secteurs.length > 1 ? "s" : ""}`}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-4 text-xs font-medium">
        <span className="flex items-center gap-1 text-clk-success">
          <Check className="h-3.5 w-3.5" /> {present}
        </span>
        <span className="flex items-center gap-1 text-foreground-muted">
          <X className="h-3.5 w-3.5" /> {absent}
        </span>
        <div className="flex items-center gap-1 border-l border-border pl-3">
          {!isPast && (
            <button
              onClick={() => setEditing(true)}
              aria-label={`Modifier la session ${session.title}`}
              title="Modifier la session"
              className="flex shrink-0 items-center gap-1.5 rounded-lg p-1.5 text-foreground-muted transition-colors duration-150 hover:bg-clk-primary/10 hover:text-clk-primary"
            >
              <Pencil className="h-4 w-4" />
            </button>
          )}
          <DeleteSessionButton sessionId={session.id} title={session.title} />
        </div>
      </div>
    </div>
  );
}
