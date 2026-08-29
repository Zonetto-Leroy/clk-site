"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Send } from "lucide-react";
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
      <div className="clk-fade-in rounded-xl border border-clk-primary/40 bg-background-elevated p-4">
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
    <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-background-elevated p-4 transition-colors duration-150 hover:border-clk-primary/40">
      <div className="min-w-0">
        <div className="truncate text-sm font-semibold">{session.title}</div>
        <div className="text-xs text-foreground-muted">
          {session.date}
          {session.region && ` · ${session.region}`}
          {session.secteurs.length > 0 &&
            ` · ${session.secteurs.length} secteur${session.secteurs.length > 1 ? "s" : ""}`}
          {isPast && " · Terminée"}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3 text-xs font-medium">
        <span className="text-clk-success">
          {present} présent{present > 1 ? "s" : ""}
        </span>
        <span className="text-foreground-muted">
          {absent} absent{absent > 1 ? "s" : ""}
        </span>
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
  );
}
