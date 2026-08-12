import { CalendarDays, Clock, User, MapPin, Target } from "lucide-react";
import { fetchSessionAnnouncements } from "@/lib/discord";
import { getSession } from "@/lib/auth";
import { parseSessionDescription } from "@/lib/parseSessionDescription";
import SessionRsvpPanel from "./SessionRsvpPanel";

const SESSIONS_CHANNEL_ID = process.env.SESSIONS_CHANNEL_ID;

const FIELD_ICONS: Record<string, typeof CalendarDays> = {
  date: CalendarDays,
  heure: Clock,
  organisateur: User,
  serveur: MapPin,
  "type de session": Target,
};

function fieldIcon(label: string) {
  return FIELD_ICONS[label.toLowerCase()] ?? Target;
}

export default async function SessionsPage() {
  const [sessions, session] = await Promise.all([
    SESSIONS_CHANNEL_ID ? fetchSessionAnnouncements(SESSIONS_CHANNEL_ID, 10) : Promise.resolve([]),
    getSession(),
  ]);

  const currentUser = session
    ? { id: session.discordId, name: session.username, avatarUrl: session.avatarUrl }
    : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="mb-10 text-center">
        <h1 className="font-display text-3xl font-semibold uppercase tracking-wide">
          Sessions RP
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-foreground-muted">
          Les prochaines sessions organisées par l&apos;équipe CLK.
        </p>
      </div>

      {sessions.length > 0 ? (
        <div className="space-y-6">
          {sessions.map((s) => {
            const { fields, description } = parseSessionDescription(s.description);
            return (
              <div key={s.id} className="rounded-2xl border border-border bg-background-elevated p-6">
                <h2 className="font-display text-lg font-semibold uppercase tracking-wide">{s.title}</h2>

                {fields.length > 0 && (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {fields.map((f) => {
                      const Icon = fieldIcon(f.label);
                      return (
                        <div key={f.label} className="flex items-center gap-2 text-sm">
                          <Icon className="h-4 w-4 shrink-0 text-foreground-muted" />
                          <span className="text-foreground-muted">{f.label} :</span>
                          <span className="font-medium">{f.value}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {description && (
                  <p className="mt-4 whitespace-pre-wrap text-sm text-foreground-muted">{description}</p>
                )}

                <SessionRsvpPanel
                  sessionId={s.id}
                  currentUser={currentUser}
                  canParticipate={session?.isMember ?? false}
                />
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-background-elevated p-8 text-center text-sm text-foreground-muted">
          Aucune session prévue pour le moment. Rejoins le Discord pour être informé dès qu&apos;une
          session est annoncée.
        </div>
      )}
    </div>
  );
}
