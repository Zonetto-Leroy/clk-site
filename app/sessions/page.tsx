import { CalendarDays, Clock, User, MapPin, Target, Compass } from "lucide-react";
import { fetchSessionAnnouncements } from "@/lib/discord";
import { getSession, isStaff, isVerifiedMember } from "@/lib/auth";
import { parseSessionDescription } from "@/lib/parseSessionDescription";
import type { SessionRegion } from "@/lib/sessionRsvp";
import DeleteSessionButton from "@/app/components/DeleteSessionButton";
import SessionRsvpPanel from "./SessionRsvpPanel";

const SESSIONS_CHANNEL_ID = process.env.SESSIONS_CHANNEL_ID;

const FIELD_ICONS: Record<string, typeof CalendarDays> = {
  heure: Clock,
  organisateur: User,
  serveur: MapPin,
  "type de session": Target,
  région: Compass,
};

function parseSessionRegion(value: string | undefined): SessionRegion | null {
  return value === "Nord" || value === "Sud" ? value : null;
}

function fieldIcon(label: string) {
  return FIELD_ICONS[label.toLowerCase()] ?? Target;
}

function parseDateBadge(dateValue: string | undefined) {
  if (!dateValue) return null;
  const match = dateValue.match(/(\d{1,2})[/.](\d{1,2})[/.](\d{2,4})/);
  if (!match) return null;
  const months = [
    "JANV", "FÉVR", "MARS", "AVR", "MAI", "JUIN",
    "JUIL", "AOÛT", "SEPT", "OCT", "NOV", "DÉC",
  ];
  const day = match[1].padStart(2, "0");
  const monthIndex = Math.min(Math.max(parseInt(match[2], 10) - 1, 0), 11);
  return { day, month: months[monthIndex] };
}

export default async function SessionsPage() {
  const [sessions, session] = await Promise.all([
    SESSIONS_CHANNEL_ID ? fetchSessionAnnouncements(SESSIONS_CHANNEL_ID, 10) : Promise.resolve([]),
    getSession(),
  ]);

  const currentUser = session
    ? { id: session.discordId, name: session.username, avatarUrl: session.avatarUrl }
    : null;

  const chpRoleId = process.env.CHP_ROLE_ID;
  const hasChpRole = Boolean(session && chpRoleId && session.roles.some((r) => r.id === chpRoleId));
  const staff = isStaff(session);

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
            const dateField = fields.find((f) => f.label.toLowerCase() === "date");
            const otherFields = fields.filter((f) => f.label.toLowerCase() !== "date");
            const dateBadge = parseDateBadge(dateField?.value);
            const sessionRegion = parseSessionRegion(
              fields.find((f) => f.label.toLowerCase() === "région")?.value
            );

            return (
              <div
                key={s.id}
                className="overflow-hidden rounded-2xl border border-border bg-background-elevated transition-shadow duration-200 hover:shadow-sm"
              >
                <div className="flex items-stretch gap-5 bg-clk-primary/5 p-6 sm:p-8">
                  {dateBadge && (
                    <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-clk-primary text-white">
                      <span className="text-xl font-bold leading-none">{dateBadge.day}</span>
                      <span className="mt-1 text-[10px] font-semibold tracking-widest">{dateBadge.month}</span>
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-lg font-semibold uppercase tracking-wide">{s.title}</h2>
                    {dateField && !dateBadge && (
                      <p className="mt-1 text-sm text-foreground-muted">{dateField.value}</p>
                    )}
                  </div>
                  {staff && (
                    <DeleteSessionButton
                      sessionId={s.id}
                      title={s.title}
                      className="shrink-0 self-start rounded-lg p-1.5 text-foreground-muted/70 transition-colors duration-150 hover:bg-clk-danger/10 hover:text-clk-danger"
                    />
                  )}
                </div>

                <div className="p-6 sm:p-8">
                  {otherFields.length > 0 && (
                    <div
                      className={`grid gap-4 ${
                        otherFields.length === 1
                          ? ""
                          : otherFields.length === 2
                          ? "sm:grid-cols-2"
                          : "sm:grid-cols-3"
                      }`}
                    >
                      {otherFields.map((f) => {
                        const Icon = fieldIcon(f.label);
                        return (
                          <div
                            key={f.label}
                            className="rounded-xl border border-border p-4 text-center transition-colors duration-150 hover:border-clk-primary/40"
                          >
                            <Icon className="mx-auto h-5 w-5 text-foreground-muted" />
                            <div className="mt-2 truncate text-sm font-semibold">{f.value}</div>
                            <div className="text-xs text-foreground-muted">{f.label}</div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {description && (
                    <p className="mt-6 whitespace-pre-wrap text-sm text-foreground-muted">{description}</p>
                  )}

                  <SessionRsvpPanel
                    sessionId={s.id}
                    currentUser={currentUser}
                    canParticipate={isVerifiedMember(session)}
                    hasChpRole={hasChpRole}
                    sessionRegion={sessionRegion}
                  />
                </div>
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
