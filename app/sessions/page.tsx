import { Clock, User, MapPin, Target, Compass, MapPinned, CalendarDays, ChevronDown, type LucideIcon } from "lucide-react";
import { listSessions, type SiteSession } from "@/lib/sessions";
import { getSession, isStaff, isVerifiedMember } from "@/lib/auth";
import { getRsvps } from "@/lib/sessionRsvp";
import { parseFrenchDate, isSessionPast } from "@/lib/sessionDate";
import DeleteSessionButton from "@/app/components/DeleteSessionButton";
import SessionRsvpPanel from "./SessionRsvpPanel";

const MONTHS = ["JANV", "FÉVR", "MARS", "AVR", "MAI", "JUIN", "JUIL", "AOÛT", "SEPT", "OCT", "NOV", "DÉC"];
const WEEKDAYS = ["DIM", "LUN", "MAR", "MER", "JEU", "VEN", "SAM"];

type Tag = { label: string; icon: LucideIcon };

function dateBadge(dateValue: string) {
  const parsed = parseFrenchDate(dateValue);
  if (!parsed) return null;
  return {
    day: String(parsed.getDate()).padStart(2, "0"),
    month: MONTHS[parsed.getMonth()],
    weekday: WEEKDAYS[parsed.getDay()],
  };
}

function sessionTags(s: SiteSession): Tag[] {
  return [
    { label: s.heure, icon: Clock },
    { label: s.type, icon: Target },
    { label: s.region, icon: Compass },
    { label: s.organisateur, icon: User },
    { label: s.serveur, icon: MapPin },
  ].filter((t): t is Tag => Boolean(t.label?.trim()));
}

export default async function SessionsPage() {
  const [allSessions, session] = await Promise.all([listSessions(), getSession()]);

  const upcoming = allSessions
    .filter((s) => !isSessionPast(s.date))
    .sort((a, b) => (parseFrenchDate(a.date)?.getTime() ?? 0) - (parseFrenchDate(b.date)?.getTime() ?? 0));
  const past = allSessions
    .filter((s) => isSessionPast(s.date))
    .sort((a, b) => (parseFrenchDate(b.date)?.getTime() ?? 0) - (parseFrenchDate(a.date)?.getTime() ?? 0));

  const pastWithCounts = await Promise.all(
    past.map(async (s) => {
      const rsvps = await getRsvps(s.id);
      return { session: s, present: rsvps.filter((r) => r.status === "present").length };
    })
  );

  const currentUser = session
    ? { id: session.discordId, name: session.displayName, avatarUrl: session.avatarUrl }
    : null;

  const chpRoleId = process.env.CHP_ROLE_ID;
  const hasChpRole = Boolean(session && chpRoleId && session.roles.some((r) => r.id === chpRoleId));
  const leoRoleId = process.env.LEO_ROLE_ID;
  const probationaryLeoRoleId = process.env.PROBATIONARY_LEO_ROLE_ID;
  const hasLeoRole = Boolean(
    session &&
      session.roles.some((r) => r.id === leoRoleId || r.id === probationaryLeoRoleId)
  );
  const dispatcherRoleId = process.env.DISPATCHER_ROLE_ID;
  const hasDispatcherRole = Boolean(session && dispatcherRoleId && session.roles.some((r) => r.id === dispatcherRoleId));
  const amrRoleId = process.env.AMR_ROLE_ID;
  const hasAmrRole = Boolean(session && amrRoleId && session.roles.some((r) => r.id === amrRoleId));
  const staff = isStaff(session);

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <div className="mb-12 text-center">
        <h1 className="font-display text-3xl font-semibold uppercase tracking-wide">Sessions RP</h1>
        <p className="mx-auto mt-3 max-w-xl text-foreground-muted">
          Les prochaines sessions organisées par l&apos;équipe CLK.
        </p>
      </div>

      {upcoming.length > 0 ? (
        <div className="relative ml-3 space-y-10 border-l-2 border-border pl-6 sm:ml-4 sm:pl-8">
          {upcoming.map((s, index) => {
            const badge = dateBadge(s.date);
            const tags = sessionTags(s);
            const isNext = index === 0;

            return (
              <article key={s.id} className="clk-fade-in relative">
                <span
                  className={`absolute -left-[31px] top-2 h-3.5 w-3.5 rounded-full ring-4 sm:-left-[39px] ${
                    isNext ? "bg-clk-danger ring-clk-danger/15" : "bg-clk-primary ring-clk-primary/10"
                  }`}
                />

                <div className="overflow-hidden rounded-2xl border border-border bg-background-elevated transition-shadow duration-200 hover:shadow-md">
                  <div className="border-b border-border p-6 sm:p-7">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {badge && (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-clk-primary px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
                              <CalendarDays className="h-3.5 w-3.5" /> {badge.weekday} {badge.day} {badge.month}
                            </span>
                          )}
                          {isNext && (
                            <span className="inline-flex items-center rounded-full bg-clk-danger/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-clk-danger">
                              Prochaine session
                            </span>
                          )}
                        </div>
                        <h2 className="mt-3 truncate font-display text-2xl font-semibold uppercase tracking-wide">
                          {s.title}
                        </h2>
                      </div>
                      {staff && (
                        <DeleteSessionButton
                          sessionId={s.id}
                          title={s.title}
                          className="shrink-0 rounded-lg p-1.5 text-foreground-muted/70 transition-colors duration-150 hover:bg-clk-danger/10 hover:text-clk-danger"
                        />
                      )}
                    </div>

                    {tags.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {tags.map((t) => (
                          <span
                            key={t.label}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground-muted"
                          >
                            <t.icon className="h-3.5 w-3.5" /> {t.label}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="p-6 sm:p-7">
                    {s.secteurs.length > 0 && (
                      <div className="mb-6">
                        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-foreground-muted">
                          <MapPinned className="h-3.5 w-3.5" /> Secteurs de patrouille annoncés
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {s.secteurs.map((secteur) => (
                            <span
                              key={secteur}
                              className="rounded-full border border-clk-primary/30 bg-clk-primary/5 px-2.5 py-1 text-xs font-medium text-clk-primary"
                            >
                              {secteur}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {s.description && (
                      <p className="mb-6 whitespace-pre-wrap text-sm text-foreground-muted">{s.description}</p>
                    )}

                    <SessionRsvpPanel
                      sessionId={s.id}
                      currentUser={currentUser}
                      canParticipate={isVerifiedMember(session)}
                      hasChpRole={hasChpRole}
                      hasLeoRole={hasLeoRole}
                      hasDispatcherRole={hasDispatcherRole}
                      hasAmrRole={hasAmrRole}
                      sessionRegion={s.region}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-background-elevated p-8 text-center text-sm text-foreground-muted">
          Aucune session prévue pour le moment. Rejoins le Discord pour être informé dès qu&apos;une
          session est annoncée.
        </div>
      )}

      {pastWithCounts.length > 0 && (
        <details className="clk-fade-in group mt-12">
          <summary className="flex cursor-pointer list-none items-center justify-between rounded-xl border border-border bg-background-elevated px-5 py-3.5 text-sm font-semibold uppercase tracking-wide text-foreground-muted transition-colors duration-150 hover:text-foreground">
            Sessions passées ({pastWithCounts.length})
            <ChevronDown className="h-4 w-4 transition-transform duration-200 group-open:rotate-180" />
          </summary>
          <div className="mt-3 space-y-2">
            {pastWithCounts.map(({ session: s, present }) => {
              const badge = dateBadge(s.date);
              return (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-4 rounded-xl border border-border px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{s.title}</div>
                    <div className="text-xs text-foreground-muted">
                      {badge ? `${badge.weekday} ${badge.day} ${badge.month}` : s.date}
                      {s.type && ` · ${s.type}`}
                      {s.region && ` · ${s.region}`}
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-medium text-foreground-muted">
                    {present} présent{present > 1 ? "s" : ""}
                  </span>
                </div>
              );
            })}
          </div>
        </details>
      )}
    </div>
  );
}
