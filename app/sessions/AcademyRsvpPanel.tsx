"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X, LogOut, GraduationCap, ShieldCheck, User, Users, RefreshCw } from "lucide-react";
import type { SessionRsvp, SessionRole } from "@/lib/sessionRsvp";

type CurrentUser = { id: string; name: string; avatarUrl: string | null };

const ROLES: { value: SessionRole; label: string; icon: typeof GraduationCap }[] = [
  { value: "Formateur", label: "Formateur", icon: GraduationCap },
  { value: "Assistant", label: "Assistant", icon: ShieldCheck },
  { value: "Participant", label: "Participant", icon: User },
];

export default function AcademyRsvpPanel({
  sessionId,
  currentUser,
  canParticipate,
  /** Rôle Discord LEO Supervisor ou FTO — condition l'accès au choix Formateur. */
  canFormateur,
  /** Rôle Discord LEO Supervisor, FTO ou LEO confirmé — condition l'accès au choix Assistant. */
  canAssistant,
}: {
  sessionId: string;
  currentUser: CurrentUser | null;
  canParticipate: boolean;
  canFormateur: boolean;
  canAssistant: boolean;
}) {
  const router = useRouter();
  const [rsvps, setRsvps] = useState<SessionRsvp[] | null>(null);
  const [choosing, setChoosing] = useState(false);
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

  const submit = async (status: "present" | "absent", role: SessionRole | null) => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/sessions/${sessionId}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, role, region: null, department: null }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Impossible d'enregistrer ta réponse.");
        return;
      }
      setRsvps((prev) => [...(prev || []).filter((r) => r.userId !== data.rsvp.userId), data.rsvp]);
      setChoosing(false);
      router.refresh();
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
    router.refresh();
  };

  if (rsvps === null) {
    return (
      <div className="rounded-xl border border-border bg-background p-4 text-sm text-foreground-muted">
        Chargement…
      </div>
    );
  }

  const present = rsvps.filter((r) => r.status === "present");
  const absent = rsvps.filter((r) => r.status === "absent");
  const visibleRoles = ROLES.filter(
    (r) => (r.value !== "Formateur" || canFormateur) && (r.value !== "Assistant" || canAssistant)
  );

  const columns = ROLES.map((r) => ({
    key: r.value,
    label: r.label,
    icon: r.icon,
    members: present.filter((p) => p.role === r.value),
  }));

  return (
    <div className="rounded-xl border border-border bg-background p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-foreground-muted">
          <Users className="h-3.5 w-3.5" /> Ta présence
        </p>
        <span className="text-xs text-foreground-muted">
          {present.length} présent{present.length > 1 ? "s" : ""} · {absent.length} non présent
          {absent.length > 1 ? "s" : ""}
        </span>
      </div>

      {!currentUser ? (
        <a
          href="/api/auth/discord/login"
          className="clk-fade-in inline-flex items-center gap-2 rounded-full bg-clk-danger px-4 py-2 text-sm font-semibold text-white transition-all duration-150 hover:opacity-90"
        >
          Se connecter pour indiquer ta présence
        </a>
      ) : !canParticipate ? (
        <p className="clk-fade-in text-sm text-foreground-muted">
          Veuillez passer votre WL pour vous inscrire à la prochaine session.
        </p>
      ) : choosing ? (
        <div key="role" className="clk-fade-in">
          <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-foreground-muted">
            Choisis ton rôle pour cette session
          </p>
          <div className="grid grid-cols-3 gap-2 sm:max-w-sm">
            {visibleRoles.map((r) => (
              <button
                key={r.value}
                onClick={() => submit("present", r.value)}
                disabled={submitting}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-background-elevated py-3 text-sm font-medium transition-all duration-150 hover:border-clk-danger/60 hover:bg-clk-danger/5 disabled:opacity-50"
              >
                <r.icon className="h-6 w-6 shrink-0" /> {r.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => setChoosing(false)}
            className="mt-2.5 rounded-full px-1 text-sm text-foreground-muted transition-colors duration-150 hover:text-foreground"
          >
            Annuler
          </button>
          {!canAssistant && (
            <p className="mt-2 text-xs text-foreground-muted">
              Le rôle LEO n&apos;apparaît pas ?{" "}
              <a href="/api/auth/discord/login" className="underline underline-offset-2 hover:text-foreground">
                Rafraîchis tes rôles
              </a>
              .
            </p>
          )}
        </div>
      ) : myRsvp ? (
        <div key="rsvp" className="clk-fade-in flex flex-wrap items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors duration-150 ${
              myRsvp.status === "present"
                ? "bg-clk-success/10 text-clk-success"
                : "bg-clk-danger/10 text-clk-danger"
            }`}
          >
            {myRsvp.status === "present" ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
            {myRsvp.status === "present" ? `Présent — ${myRsvp.role}` : "Non présent"}
          </span>
          {myRsvp.status === "present" && (
            <button
              onClick={() => setChoosing(true)}
              disabled={submitting}
              className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs font-medium text-foreground-muted transition-all duration-150 hover:text-foreground disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Changer
            </button>
          )}
          <button
            onClick={unregister}
            disabled={submitting}
            className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs font-medium text-foreground-muted transition-all duration-150 hover:text-foreground disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" /> Se désinscrire
          </button>
        </div>
      ) : (
        <div key="initial" className="clk-fade-in flex gap-2">
          <button
            onClick={() => setChoosing(true)}
            className="flex items-center gap-1.5 rounded-full bg-clk-success px-4 py-2 text-sm font-semibold text-white transition-all duration-150 hover:opacity-90"
          >
            <Check className="h-4 w-4" /> Participer
          </button>
          <button
            onClick={() => submit("absent", null)}
            disabled={submitting}
            className="flex items-center gap-1.5 rounded-full border border-clk-danger/50 px-4 py-2 text-sm font-semibold text-clk-danger transition-all duration-150 hover:bg-clk-danger/10 disabled:opacity-50"
          >
            <X className="h-4 w-4" /> Non présent
          </button>
        </div>
      )}

      {error && <p className="mt-2 text-xs text-clk-danger">{error}</p>}

      {(present.length > 0 || absent.length > 0) && (
        <div className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3 border-t border-border pt-5">
          {columns.map((col) => (
            <div key={col.key} className="rounded-lg border border-border bg-background-elevated p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-foreground-muted">
                <col.icon className="h-4 w-4 shrink-0" /> {col.label}
                <span className="ml-auto rounded-full bg-border px-1.5 py-0.5 text-[10px] font-bold text-foreground-muted">
                  {col.members.length}
                </span>
              </p>
              <div className="mt-2.5 space-y-2">
                {col.members.length > 0 ? (
                  col.members.map((r) => (
                    <div key={r.userId} className="clk-fade-in flex items-center gap-2">
                      {r.userAvatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={r.userAvatarUrl} alt="" className="h-7 w-7 shrink-0 rounded-full" />
                      ) : (
                        <span className="h-7 w-7 shrink-0 rounded-full bg-clk-primary" />
                      )}
                      <span className="min-w-0 truncate text-sm font-medium">{r.userName}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-foreground-muted">Personne pour l&apos;instant.</p>
                )}
              </div>
            </div>
          ))}

          <div className="rounded-lg border border-border bg-background-elevated p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-foreground-muted">
              <X className="h-4 w-4" /> Non présents
              <span className="ml-auto rounded-full bg-border px-1.5 py-0.5 text-[10px] font-bold text-foreground-muted">
                {absent.length}
              </span>
            </p>
            <div className="mt-2.5 space-y-2">
              {absent.length > 0 ? (
                absent.map((r) => (
                  <div key={r.userId} className="clk-fade-in flex items-center gap-2 text-foreground-muted">
                    {r.userAvatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.userAvatarUrl} alt="" className="h-7 w-7 shrink-0 rounded-full opacity-70" />
                    ) : (
                      <span className="h-7 w-7 shrink-0 rounded-full bg-clk-primary opacity-70" />
                    )}
                    <span className="min-w-0 truncate text-sm font-medium">{r.userName}</span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-foreground-muted">Personne pour l&apos;instant.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
