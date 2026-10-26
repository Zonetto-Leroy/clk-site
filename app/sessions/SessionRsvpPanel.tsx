"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X, LogOut, ShieldCheck, Flame, User, Siren, Users, Headset, RefreshCw, HeartPulse } from "lucide-react";
import type { SessionRsvp, SessionRole, SessionRegion, SessionDepartment } from "@/lib/sessionRsvp";
import { REGION_DEPARTMENTS, ALL_DEPARTMENTS, primaryDepartment, chpCap } from "@/lib/sessionRsvp";

type CurrentUser = { id: string; name: string; avatarUrl: string | null };
type Step = "role" | "department";
type IconSpec = { icon: typeof ShieldCheck; logo?: string };

function ServiceIcon({ spec, className }: { spec: IconSpec; className: string }) {
  if (spec.logo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={spec.logo} alt="" className={`${className} shrink-0 rounded-full object-contain`} />;
  }
  const Icon = spec.icon;
  return <Icon className={`${className} shrink-0`} />;
}

const ROLES: { value: SessionRole; label: string; icon: typeof ShieldCheck; logo?: string }[] = [
  { value: "LEO", label: "LEO", icon: ShieldCheck },
  { value: "Pompier", label: "Pompier", icon: Flame, logo: "/logo-lafd.png" },
  { value: "Dispatch", label: "Dispatch", icon: Headset, logo: "/logo-dispatch.png" },
  { value: "AMR", label: "AMR", icon: HeartPulse, logo: "/logo-amr.png" },
  { value: "Civil", label: "Civil", icon: User },
];

const DEPARTMENT_META: Record<SessionDepartment, { label: string; icon: typeof ShieldCheck; logo: string }> = {
  LAPD: { label: "LAPD", icon: ShieldCheck, logo: "/logo-lapd.png" },
  LASD: { label: "LASD", icon: ShieldCheck, logo: "/logo-lasd.png" },
  CHP: { label: "CHP", icon: Siren, logo: "/logo-chp.png" },
};

export default function SessionRsvpPanel({
  sessionId,
  currentUser,
  canParticipate,
  hasChpRole,
  hasLeoRole,
  hasDispatcherRole,
  hasAmrRole,
  sessionRegion,
}: {
  sessionId: string;
  currentUser: CurrentUser | null;
  canParticipate: boolean;
  hasChpRole: boolean;
  /** Rôle Discord "Law Enforcement Officer" — condition l'accès au choix LEO. */
  hasLeoRole: boolean;
  /** Rôle Discord "Dispatcher" — condition l'accès au choix Dispatch, en plus du reste (LEO/Pompier/Civil restent disponibles). */
  hasDispatcherRole: boolean;
  /** Rôle Discord "AMR" — condition l'accès au choix AMR, en plus du reste. */
  hasAmrRole: boolean;
  /** Région fixée par l'organisateur à la création de la session — pas un choix du participant. */
  sessionRegion: SessionRegion | null;
}) {
  const router = useRouter();
  const [rsvps, setRsvps] = useState<SessionRsvp[] | null>(null);
  const [step, setStep] = useState<Step | null>(null);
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
    department: SessionDepartment | null
  ) => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/sessions/${sessionId}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, role, region: sessionRegion, department }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Impossible d'enregistrer ta réponse.");
        return;
      }
      setRsvps((prev) => [...(prev || []).filter((r) => r.userId !== data.rsvp.userId), data.rsvp]);
      setStep(null);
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
  const departmentPool = sessionRegion ? REGION_DEPARTMENTS[sessionRegion] : ALL_DEPARTMENTS;
  const visibleDepartments = departmentPool.filter((d) => d !== "CHP" || hasChpRole);
  const visibleRoles = ROLES.filter(
    (r) =>
      (r.value !== "LEO" || hasLeoRole) &&
      (r.value !== "Dispatch" || hasDispatcherRole) &&
      (r.value !== "AMR" || hasAmrRole)
  );

  // CHP est plafonné à la moitié de l'effectif du département principal de la région
  // (voir chpCap dans lib/sessionRsvp.ts) — on exclut l'utilisateur courant du calcul pour
  // ne pas se bloquer lui-même s'il change de choix.
  const others = present.filter((r) => r.userId !== currentUser?.id);
  const primary = sessionRegion ? primaryDepartment(sessionRegion) : null;
  const primaryCount = primary ? others.filter((r) => r.role === "LEO" && r.department === primary).length : 0;
  const chpCurrentCount = others.filter((r) => r.role === "LEO" && r.department === "CHP").length;
  const chpMax = primary ? chpCap(primaryCount) : null;
  const chpFull = chpMax !== null && chpCurrentCount >= chpMax;

  const serviceColumns: { key: string; label: string; icon: typeof ShieldCheck; logo?: string; members: SessionRsvp[] }[] = [
    ...departmentPool.map((d) => ({
      key: d,
      label: DEPARTMENT_META[d].label,
      icon: DEPARTMENT_META[d].icon,
      logo: DEPARTMENT_META[d].logo,
      members: present.filter((r) => r.role === "LEO" && r.department === d),
    })),
    {
      key: "Pompier",
      label: "Pompier",
      icon: Flame,
      logo: "/logo-lafd.png",
      members: present.filter((r) => r.role === "Pompier"),
    },
    {
      key: "Dispatch",
      label: "Dispatch",
      icon: Headset,
      logo: "/logo-dispatch.png",
      members: present.filter((r) => r.role === "Dispatch"),
    },
    {
      key: "AMR",
      label: "AMR",
      icon: HeartPulse,
      logo: "/logo-amr.png",
      members: present.filter((r) => r.role === "AMR"),
    },
    { key: "Civil", label: "Civil", icon: User, members: present.filter((r) => r.role === "Civil") },
  ];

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
      ) : step === "department" ? (
        <div key="department" className="clk-fade-in">
          <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-foreground-muted">
            Choisis ton département{sessionRegion ? ` — ${sessionRegion}` : ""}
          </p>
          <div className="grid grid-cols-3 gap-2 sm:max-w-sm">
            {visibleDepartments.map((value) => {
              const meta = DEPARTMENT_META[value];
              const full = value === "CHP" && chpFull;
              return (
                <button
                  key={value}
                  onClick={() => submit("present", "LEO", value)}
                  disabled={submitting || full}
                  title={full ? `Places CHP limitées (${chpMax} max pour ${primaryCount} ${primary} inscrits)` : undefined}
                  className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-background-elevated py-3 text-sm font-medium transition-all duration-150 hover:border-clk-primary/60 hover:bg-clk-primary/5 disabled:opacity-50"
                >
                  <ServiceIcon spec={meta} className="h-6 w-6" /> {meta.label}
                  {value === "CHP" && chpMax !== null && (
                    <span className="text-[10px] font-normal text-foreground-muted">
                      {chpCurrentCount} / {chpMax}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <button
            onClick={() => setStep("role")}
            className="mt-2.5 rounded-full px-1 text-sm text-foreground-muted transition-colors duration-150 hover:text-foreground"
          >
            ← Retour
          </button>
          {chpFull && (
            <p className="mt-2 text-xs text-foreground-muted">
              Places CHP limitées à {chpMax} pour {primaryCount} {primary} inscrits pour l&apos;instant.
            </p>
          )}
          {!hasChpRole && (
            <p className="mt-2 text-xs text-foreground-muted">
              Le rôle CHP n&apos;apparaît pas ?{" "}
              <a href="/api/auth/discord/login" className="underline underline-offset-2 hover:text-foreground">
                Rafraîchis tes rôles
              </a>
              .
            </p>
          )}
        </div>
      ) : step === "role" ? (
        <div key="role" className="clk-fade-in">
          <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-foreground-muted">
            Choisis ton rôle pour cette session
          </p>
          <div className="grid grid-cols-3 gap-2 sm:max-w-sm">
            {visibleRoles.map((r) => (
              <button
                key={r.value}
                onClick={() => (r.value === "LEO" ? setStep("department") : submit("present", r.value, null))}
                disabled={submitting}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-background-elevated py-3 text-sm font-medium transition-all duration-150 hover:border-clk-danger/60 hover:bg-clk-danger/5 disabled:opacity-50"
              >
                <ServiceIcon spec={r} className="h-6 w-6" /> {r.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => setStep(null)}
            className="mt-2.5 rounded-full px-1 text-sm text-foreground-muted transition-colors duration-150 hover:text-foreground"
          >
            Annuler
          </button>
          {!hasLeoRole && (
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
            {myRsvp.status === "present"
              ? `Présent — ${myRsvp.role}${myRsvp.department ? ` · ${myRsvp.department}` : ""}`
              : "Non présent"}
          </span>
          {myRsvp.status === "present" && (
            <button
              onClick={() => setStep("role")}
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
            onClick={() => setStep("role")}
            className="flex items-center gap-1.5 rounded-full bg-clk-success px-4 py-2 text-sm font-semibold text-white transition-all duration-150 hover:opacity-90"
          >
            <Check className="h-4 w-4" /> Participer
          </button>
          <button
            onClick={() => submit("absent", null, null)}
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
          {serviceColumns.map((col) => (
            <div key={col.key} className="rounded-lg border border-border bg-background-elevated p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-foreground-muted">
                <ServiceIcon spec={col} className="h-4 w-4" /> {col.label}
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
