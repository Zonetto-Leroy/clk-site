import { redirect } from "next/navigation";
import { getSession, isStaff } from "@/lib/auth";
import { listSessions } from "@/lib/sessions";
import { getRsvps } from "@/lib/sessionRsvp";
import { isSessionPast } from "@/lib/sessionDate";
import SessionCreateForm from "./SessionCreateForm";
import SessionHistoryItem from "./SessionHistoryItem";

export default async function StaffSessionsPage() {
  const session = await getSession();
  if (!session) redirect("/api/auth/discord/login");

  if (!isStaff(session)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
        <h1 className="font-display text-3xl font-semibold uppercase tracking-wide">Accès réservé</h1>
        <p className="mt-4 text-foreground-muted">
          Cette section est réservée à l&apos;équipe CLK.
        </p>
      </div>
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
      };
    })
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="mb-10">
        <span className="inline-flex items-center rounded-full border border-clk-primary/40 bg-clk-primary/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-clk-primary">
          Équipe CLK
        </span>
        <h1 className="mt-4 font-display text-3xl font-semibold uppercase tracking-wide">Sessions RP</h1>
        <p className="mt-2 text-foreground-muted">
          Crée une nouvelle session (le site en garde le détail, Discord ne reçoit qu&apos;une annonce
          avec un lien) et consulte l&apos;historique. Une session reste modifiable jusqu&apos;à sa date ;
          passé ce délai, elle n&apos;est plus que consultable.
        </p>
      </div>

      <SessionCreateForm />

      <section className="mt-10">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-foreground-muted">
          Historique ({history.length})
        </h2>
        {history.length > 0 ? (
          <div className="space-y-2">
            {history.map(({ session: s, present, absent }) => (
              <SessionHistoryItem
                key={s.id}
                session={s}
                present={present}
                absent={absent}
                isPast={isSessionPast(s.date)}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-foreground-muted">Aucune session pour le moment.</p>
        )}
      </section>
    </div>
  );
}
