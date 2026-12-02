import { redirect } from "next/navigation";
import { CalendarClock, CalendarCheck2, Users2 } from "lucide-react";
import { getSession, isStaff } from "@/lib/auth";
import { listSessions } from "@/lib/sessions";
import { getRsvps } from "@/lib/sessionRsvp";
import { isSessionPast, parseFrenchDate } from "@/lib/sessionDate";
import SessionCreateForm from "./SessionCreateForm";
import SessionHistoryItem from "./SessionHistoryItem";
import AccessDenied from "@/app/components/AccessDenied";
import PageHeader from "@/app/components/PageHeader";

export default async function StaffSessionsPage() {
  const session = await getSession();
  if (!session) redirect("/api/auth/discord/login");

  if (!isStaff(session)) {
    return (
      <AccessDenied>
          Cette section est réservée à l&apos;équipe CLK.
        </AccessDenied>
    );
  }

  const sessions = await listSessions();
  const history = await Promise.all(
    sessions.map(async (s) => {
      const rsvps = await getRsvps(s.id);
      return {
        session: s,
        present: rsvps.filter((r) => r.status === "present").length,
        absent: rsvps.filter((r) => r.status === "absent").length,
        isPast: isSessionPast(s.date),
      };
    })
  );

  const upcoming = history.filter((h) => !h.isPast).sort((a, b) => (parseFrenchDate(a.session.date)?.getTime() ?? 0) - (parseFrenchDate(b.session.date)?.getTime() ?? 0));
  const pastWithAttendance = history.filter((h) => h.isPast);
  const avgPresence =
    pastWithAttendance.length > 0
      ? Math.round(pastWithAttendance.reduce((sum, h) => sum + h.present, 0) / pastWithAttendance.length)
      : null;

  const stats = [
    {
      label: "Sessions à venir",
      value: String(upcoming.length),
      icon: CalendarClock,
    },
    {
      label: "Prochaine session",
      value: upcoming[0]?.session.date ?? "—",
      icon: CalendarCheck2,
    },
    {
      label: "Présence moyenne",
      value: avgPresence !== null ? `${avgPresence}` : "—",
      icon: Users2,
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <PageHeader
        align="left"
        eyebrow="Équipe CLK"
        eyebrowTone="accent"
        accent="county"
        title={<>Sessions RP</>}
        description={<>Crée une nouvelle session (le site en garde le détail, Discord ne reçoit qu&apos;une annonce
          avec un lien) et consulte l&apos;historique. Une session reste modifiable jusqu&apos;à sa date ;
          passé ce délai, elle n&apos;est plus que consultable.</>}
        className="mb-8"
      />

      <div className="mb-8 grid gap-3 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-border bg-background-elevated p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-foreground-muted">
              <s.icon className="h-4 w-4" /> {s.label}
            </div>
            <div className="mt-1.5 truncate font-display text-xl font-semibold">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,320px)_1fr]">
        <div className="lg:sticky lg:top-6 lg:self-start">
          <SessionCreateForm />
        </div>

        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-foreground-muted">
            Historique ({history.length})
          </h2>
          {history.length > 0 ? (
            <div className="space-y-2">
              {history.map(({ session: s, present, absent, isPast }) => (
                <SessionHistoryItem
                  key={s.id}
                  session={s}
                  present={present}
                  absent={absent}
                  isPast={isPast}
                />
              ))}
            </div>
          ) : (
            <p className="text-sm text-foreground-muted">Aucune session pour le moment.</p>
          )}
        </section>
      </div>
    </div>
  );
}
