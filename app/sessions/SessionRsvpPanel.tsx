"use client";

import { useEffect, useState } from "react";
import { Check, X, LogOut, ShieldCheck, Flame, User, Siren, Compass } from "lucide-react";
import type { SessionRsvp, SessionRole, SessionRegion, SessionDepartment } from "@/lib/sessionRsvp";
import { REGION_DEPARTMENTS } from "@/lib/sessionRsvp";

type CurrentUser = { id: string; name: string; avatarUrl: string | null };
type Step = "role" | "region" | "department";

const ROLES: { value: SessionRole; label: string; icon: typeof ShieldCheck }[] = [
  { value: "LEO", label: "LEO", icon: ShieldCheck },
  { value: "Pompier", label: "Pompier", icon: Flame },
  { value: "Civil", label: "Civil", icon: User },
];

const REGIONS: { value: SessionRegion; label: string; hint: string }[] = [
  { value: "Sud", label: "Sud", hint: "LAPD + CHP" },
  { value: "Nord", label: "Nord", hint: "LASD + CHP" },
];

const DEPARTMENT_META: Record<SessionDepartment, { label: string; icon: typeof ShieldCheck }> = {
  LAPD: { label: "LAPD", icon: ShieldCheck },
  LASD: { label: "LASD", icon: ShieldCheck },
  CHP: { label: "CHP", icon: Siren },
};

export default function SessionRsvpPanel({
  sessionId,
  currentUser,
  canParticipate,
  hasChpRole,
}: {
  sessionId: string;
  currentUser: CurrentUser | null;
  canParticipate: boolean;
  hasChpRole: boolean;
}) {
  const [rsvps, setRsvps] = useState<SessionRsvp[] | null>(null);
  const [step, setStep] = useState<Step | null>(null);
  const [pendingRegion, setPendingRegion] = useState<SessionRegion | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/sessions/${sessionId}/rsvp`)
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setRsvps(data.rsvps || []);
      });
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  const myRsvp = currentUser ? rsvps?.find((r) => r.userId === currentUser.id) ?? null : null;

  const submit = async (
    status: "present" | "absent",
    role: SessionRole | null,
    region: SessionRegion | null,
    department: SessionDepartment | null
  ) => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/sessions/${sessionId}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, role, region, department }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Impossible d'enregistrer ta réponse.");
        return;
      }
      setRsvps((prev) => [...(prev || []).filter((r) => r.userId !== data.rsvp.userId), data.rsvp]);
      setStep(null);
      setPendingRegion(null);
    } catch {
      setError("Erreur réseau.");
    } finally {
      setSubmitting(false);
    }
  };

  const unregister = async () => {
    if (!currentUser) return;
    setSubmitting(true);
    setRsvps((prev) => prev?.filter((r) => r.userId !== currentUser.id) ?? prev);
    await fetch(`/api/sessions/${sessionId}/rsvp`, { method: "DELETE" });
    setSubmitting(false);
  };

  if (rsvps === null) {
    return <p className="mt-6 text-sm text-foreground-muted">Chargement…</p>;
  }

  const present = rsvps.filter((r) => r.status === "present");
  const absent = rsvps.filter((r) => r.status === "absent");
  const visibleDepartments = pendingRegion
    ? REGION_DEPARTMENTS[pendingRegion].filter((d) => d !== "CHP" || hasChpRole)
    : [];

  return (
    <div className="mt-6 border-t border-border pt-6">
      {!currentUser ? (
        <a
          href="/api/auth/discord/login"
          className="inline-flex items-center gap-2 rounded-full bg-clk-danger px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
        >
          Se connecter pour indiquer ta présence
        </a>
      ) : !canParticipate ? (
        <p className="text-sm text-foreground-muted">
          Veuillez passer votre WL pour vous inscrire à la prochaine session.
        </p>
      ) : myRsvp ? (
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              myRsvp.status === "present"
                ? "bg-clk-success/10 text-clk-success"
                : "bg-clk-danger/10 text-clk-danger"
            }`}
          >
            {myRsvp.status === "present" ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
            {myRsvp.status === "present"
              ? `Présent — ${myRsvp.role}${myRsvp.department ? ` · ${myRsvp.department}` : ""}${
                  myRsvp.region ? ` (${myRsvp.region})` : ""
                }`
              : "Non présent"}
          </span>
          <button
            onClick={unregister}
            disabled={submitting}
            className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs font-medium text-foreground-muted hover:text-foreground disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" /> Se désinscrire
          </button>
        </div>
      ) : step === "department" && pendingRegion ? (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-foreground-muted">
            Choisis ton département — {pendingRegion}
          </p>
          <div className="flex flex-wrap gap-2">
            {visibleDepartments.map((value) => {
              const meta = DEPARTMENT_META[value];
              return (
                <button
                  key={value}
                  onClick={() => submit("present", "LEO", pendingRegion, value)}
                  disabled={submitting}
                  className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm font-medium hover:border-clk-primary/60 disabled:opacity-50"
                >
                  <meta.icon className="h-4 w-4" /> {meta.label}
                </button>
              );
            })}
            <button
              onClick={() => setStep("region")}
              className="rounded-full px-3 py-1.5 text-sm text-foreground-muted hover:text-foreground"
            >
              Retour
            </button>
          </div>
          {!hasChpRole && (
            <p className="mt-2 text-xs text-foreground-muted">
              Le rôle CHP n&apos;apparaît pas ? Reconnecte-toi via Discord pour rafraîchir tes rôles.
            </p>
          )}
        </div>
      ) : step === "region" ? (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-foreground-muted">
            Choisis ta région
          </p>
          <div className="flex flex-wrap gap-2">
            {REGIONS.map((r) => (
              <button
                key={r.value}
                onClick={() => {
                  setPendingRegion(r.value);
                  setStep("department");
                }}
                className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm font-medium hover:border-clk-primary/60"
              >
                <Compass className="h-4 w-4" /> {r.label}
                <span className="text-xs text-foreground-muted">({r.hint})</span>
              </button>
            ))}
            <button
              onClick={() => setStep("role")}
              className="rounded-full px-3 py-1.5 text-sm text-foreground-muted hover:text-foreground"
            >
              Retour
            </button>
          </div>
        </div>
      ) : step === "role" ? (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-foreground-muted">
            Choisis ton rôle pour cette session
          </p>
          <div className="flex flex-wrap gap-2">
            {ROLES.map((r) => (
              <button
                key={r.value}
                onClick={() => (r.value === "LEO" ? setStep("region") : submit("present", r.value, null, null))}
                disabled={submitting}
                className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm font-medium hover:border-clk-danger/60 disabled:opacity-50"
              >
                <r.icon className="h-4 w-4" /> {r.label}
              </button>
            ))}
            <button
              onClick={() => setStep(null)}
              className="rounded-full px-3 py-1.5 text-sm text-foreground-muted hover:text-foreground"
            >
              Annuler
            </button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2">
          <button
            onClick={() => setStep("role")}
            className="flex items-center gap-1.5 rounded-full bg-clk-success px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            <Check className="h-4 w-4" /> Participer
          </button>
          <button
            onClick={() => submit("absent", null, null, null)}
            disabled={submitting}
            className="flex items-center gap-1.5 rounded-full border border-clk-danger/50 px-4 py-2 text-sm font-semibold text-clk-danger transition-colors hover:bg-clk-danger/10 disabled:opacity-50"
          >
            <X className="h-4 w-4" /> Non présent
          </button>
        </div>
      )}

      {error && <p className="mt-2 text-xs text-clk-danger">{error}</p>}

      {(present.length > 0 || absent.length > 0) && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-border p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-foreground-muted">
              Présents ({present.length})
            </p>
            <div className="mt-3 space-y-2">
              {present.map((r) => (
                <div key={r.userId} className="flex items-center gap-2 text-sm">
                  {r.userAvatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.userAvatarUrl} alt="" className="h-6 w-6 rounded-full" />
                  ) : (
                    <span className="h-6 w-6 rounded-full bg-clk-primary" />
                  )}
                  <span className="min-w-0 truncate">{r.userName}</span>
                  <span className="shrink-0 text-xs text-foreground-muted">
                    ({r.role}
                    {r.department ? ` · ${r.department}` : ""}
                    {r.region ? ` · ${r.region}` : ""})
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-border p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-foreground-muted">
              Non présents ({absent.length})
            </p>
            <div className="mt-3 space-y-2">
              {absent.map((r) => (
                <div key={r.userId} className="flex items-center gap-2 text-sm text-foreground-muted">
                  {r.userAvatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.userAvatarUrl} alt="" className="h-6 w-6 rounded-full opacity-70" />
                  ) : (
                    <span className="h-6 w-6 rounded-full bg-clk-primary opacity-70" />
                  )}
                  <span className="min-w-0 truncate">{r.userName}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
