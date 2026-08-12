"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { Absence } from "@/lib/absences";
import type { StaffMember } from "@/lib/discord";

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function isActive(absence: Absence, today: string): boolean {
  return absence.startDate <= today && today <= absence.endDate;
}

function formatRange(a: Absence): string {
  const opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" };
  const start = new Date(a.startDate).toLocaleDateString("fr-FR", opts);
  const end = new Date(a.endDate).toLocaleDateString("fr-FR", opts);
  return start === end ? start : `${start} → ${end}`;
}

export default function AbsencesManager({ staffMembers }: { staffMembers: StaffMember[] }) {
  const [loading, setLoading] = useState(true);
  const [absences, setAbsences] = useState<Absence[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [startDate, setStartDate] = useState(todayStr());
  const [endDate, setEndDate] = useState(todayStr());
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch("/api/staff/absences");
        const data = await res.json();
        if (cancelled) return;
        if (res.ok) setAbsences(data.absences);
        else setError(data?.error || "Impossible de charger les absences.");
      } catch {
        if (!cancelled) setError("Erreur réseau.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/staff/absences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ startDate, endDate, reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Impossible de créer l'absence.");
        return;
      }
      setAbsences((prev) => [...(prev || []), data.absence]);
      setReason("");
      setShowForm(false);
    } catch {
      setError("Erreur réseau.");
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async (id: string) => {
    setAbsences((prev) => prev?.filter((a) => a.id !== id) ?? prev);
    await fetch(`/api/staff/absences/${id}`, { method: "DELETE" });
  };

  if (loading) {
    return <p className="text-sm text-foreground-muted">Chargement…</p>;
  }

  if (absences === null) {
    return (
      <div className="rounded-2xl border border-border bg-background-elevated p-6">
        <p className="text-sm text-foreground-muted">
          {error || "Absences non configurées — la base Redis n'est pas encore reliée au site."}
        </p>
      </div>
    );
  }

  const today = todayStr();
  const current = absences.filter((a) => isActive(a, today));
  const upcoming = absences
    .filter((a) => !isActive(a, today))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  const absentIds = new Set(current.map((a) => a.memberId));
  const available = staffMembers.filter((m) => !absentIds.has(m.id));

  const renderRow = (a: Absence) => (
    <div
      key={a.id}
      className="flex items-center gap-3 rounded-xl border border-border bg-background-elevated p-4"
    >
      {a.memberAvatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={a.memberAvatarUrl} alt="" className="h-11 w-11 shrink-0 rounded-full" />
      ) : (
        <span className="h-11 w-11 shrink-0 rounded-full bg-clk-primary" />
      )}
      <div className="min-w-0 flex-1">
        <div className="truncate text-base font-semibold">{a.memberName}</div>
        <div className="mt-0.5 text-sm text-foreground-muted">{formatRange(a)}</div>
        {a.reason && <div className="mt-0.5 truncate text-sm">{a.reason}</div>}
      </div>
      <button
        onClick={() => remove(a.id)}
        className="shrink-0 rounded-lg p-1.5 text-foreground-muted hover:bg-clk-danger/10 hover:text-clk-danger"
        aria-label={`Supprimer l'absence de ${a.memberName}`}
        title="Supprimer"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );

  return (
    <div className="space-y-8">
      <div>
        {showForm ? (
          <div className="rounded-2xl border border-border bg-background-elevated p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-foreground-muted">
                  Du
                </span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-clk-danger/60"
                />
              </label>
              <label className="text-sm">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-foreground-muted">
                  Au
                </span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-clk-danger/60"
                />
              </label>
            </div>
            <label className="mt-3 block text-sm">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-foreground-muted">
                Raison (optionnel)
              </span>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Ex: vacances, indisponible pour raisons personnelles…"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none placeholder:text-foreground-muted focus:border-clk-danger/60"
              />
            </label>
            {error && <p className="mt-2 text-xs text-clk-danger">{error}</p>}
            <div className="mt-4 flex gap-2">
              <button
                onClick={submit}
                disabled={submitting}
                className="rounded-full bg-clk-danger px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {submitting ? "Enregistrement…" : "Déclarer l'absence"}
              </button>
              <button
                onClick={() => setShowForm(false)}
                className="rounded-full border border-border px-4 py-2 text-sm font-medium text-foreground-muted hover:text-foreground"
              >
                Annuler
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium text-foreground-muted transition-colors hover:border-clk-danger/60 hover:text-foreground"
          >
            <Plus className="h-4 w-4" /> Déclarer une absence
          </button>
        )}
      </div>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-foreground-muted">
          En cours ({current.length})
        </h2>
        {current.length > 0 ? (
          <div className="space-y-2">{current.map(renderRow)}</div>
        ) : (
          <p className="text-sm text-foreground-muted">Aucune absence en cours — tout le monde est disponible.</p>
        )}
      </section>

      {staffMembers.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-foreground-muted">
            Disponibles ({available.length})
          </h2>
          {available.length > 0 ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {available.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center gap-3 rounded-xl border border-border bg-background-elevated p-3"
                >
                  {m.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.avatarUrl} alt="" className="h-9 w-9 shrink-0 rounded-full" />
                  ) : (
                    <span className="h-9 w-9 shrink-0 rounded-full bg-clk-primary" />
                  )}
                  <div className="min-w-0 truncate text-sm font-medium">{m.displayName}</div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-foreground-muted">Personne n&apos;est disponible actuellement.</p>
          )}
        </section>
      )}

      {upcoming.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-foreground-muted">
            À venir / passées ({upcoming.length})
          </h2>
          <div className="space-y-2">{upcoming.map(renderRow)}</div>
        </section>
      )}
    </div>
  );
}
