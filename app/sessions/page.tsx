import { listSessions, isAcademySession, type SiteSession } from "@/lib/sessions";
import { getSession, isStaff, isVerifiedMember } from "@/lib/auth";
import { getRsvps } from "@/lib/sessionRsvp";
import { parseFrenchDate, isSessionPast } from "@/lib/sessionDate";
import SessionsTabs from "./SessionsTabs";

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

  const isAcademy = (s: SiteSession) => isAcademySession(s.type);
  const rpUpcoming = upcoming.filter((s) => !isAcademy(s));
  const academieUpcoming = upcoming.filter(isAcademy);
  const rpPastWithCounts = pastWithCounts.filter((p) => !isAcademy(p.session));
  const academiePastWithCounts = pastWithCounts.filter((p) => isAcademy(p.session));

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

  // Académie : Formateur = LEO Supervisor ou FTO ; Assistant élargit à tout LEO confirmé
  // (Supervisor/FTO inclus) mais exclut les Probationary LEO, qui restent Participant.
  const leoSupervisorRoleId = process.env.LEO_SUPERVISOR_ROLE_ID;
  const hasLeoSupervisorRole = Boolean(
    session && leoSupervisorRoleId && session.roles.some((r) => r.id === leoSupervisorRoleId)
  );
  const ftoRoleId = process.env.FTO_ROLE_ID;
  const hasFtoRole = Boolean(session && ftoRoleId && session.roles.some((r) => r.id === ftoRoleId));
  const canFormateur = hasLeoSupervisorRole || hasFtoRole;
  const hasConfirmedLeoRole = Boolean(session && leoRoleId && session.roles.some((r) => r.id === leoRoleId));
  const canAssistant = canFormateur || hasConfirmedLeoRole;

  const staff = isStaff(session);

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <div className="mb-12 text-center">
        <h1 className="font-display text-3xl font-semibold uppercase tracking-wide">Sessions RP</h1>
        <p className="mx-auto mt-3 max-w-xl text-foreground-muted">
          Les prochaines sessions organisées par l&apos;équipe CLK.
        </p>
      </div>

      <SessionsTabs
        rpUpcoming={rpUpcoming}
        rpPastWithCounts={rpPastWithCounts}
        academieUpcoming={academieUpcoming}
        academiePastWithCounts={academiePastWithCounts}
        currentUser={currentUser}
        canParticipate={isVerifiedMember(session)}
        staff={staff}
        hasChpRole={hasChpRole}
        hasLeoRole={hasLeoRole}
        hasDispatcherRole={hasDispatcherRole}
        hasAmrRole={hasAmrRole}
        canFormateur={canFormateur}
        canAssistant={canAssistant}
      />
    </div>
  );
}
