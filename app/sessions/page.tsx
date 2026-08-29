import { Clock, User, MapPin, Target, Compass, MapPinned, type LucideIcon } from "lucide-react";
import { listSessions, type SiteSession } from "@/lib/sessions";
import { getSession, isStaff, isVerifiedMember } from "@/lib/auth";
import DeleteSessionButton from "@/app/components/DeleteSessionButton";
import SessionRsvpPanel from "./SessionRsvpPanel";

function sessionFields(s: SiteSession): Array<{ label: string; value: string; icon: LucideIcon }> {
  return [
    { label: "Heure", value: s.heure, icon: Clock },
    { label: "Organisateur", value: s.organisateur, icon: User },
    { label: "Serveur", value: s.serveur, icon: MapPin },
    { label: "Type de session", value: s.type, icon: Target },
    { label: "Région", value: s.region, icon: Compass },
  ].filter((f) => f.value.trim());
}

function parseDateBadge(dateValue: string) {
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
  const [sessions, session] = await Promise.all([listSessions(), getSession()]);

  const currentUser = session
    ? { id: session.discordId, name: session.displayName, avatarUrl: session.avatarUrl }
    : null;

  const chpRoleId = process.env.CHP_ROLE_ID;
  const hasChpRole = Boolean(session && chpRoleId && session.roles.some((r) => r.id === chpRoleId));
  const leoRoleId = process.env.LEO_ROLE_ID;
  const hasLeoRole = Boolean(session && leoRoleId && session.roles.some((r) => r.id === leoRoleId));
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
            const fields = sessionFields(s);
            const dateBadge = parseDateBadge(s.date);

            return (
              <div
                key={s.id}
                className="overflow-hidden rounded-2xl border border-border bg-background-elevated transition-shadow duration-200 hover:shadow-sm"
              >
                <div className="flex items-stretch gap-5 bg-clk-primary/5 p-6 sm:p-8">
                  {dateBadge ? (
                    <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-clk-primary text-white">
                      <span className="text-xl font-bold leading-none">{dateBadge.day}</span>
                      <span className="mt-1 text-[10px] font-semibold tracking-widest">{dateBadge.month}</span>
                    </div>
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-lg font-semibold uppercase tracking-wide">{s.title}</h2>
                    {!dateBadge && <p className="mt-1 text-sm text-foreground-muted">{s.date}</p>}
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
                  {fields.length > 0 && (
                    <div
                      className={`grid gap-4 ${
                        fields.length === 1 ? "" : fields.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"
                      }`}
                    >
                      {fields.map((f) => (
                        <div
                          key={f.label}
                          className="rounded-xl border border-border p-4 text-center transition-colors duration-150 hover:border-clk-primary/40"
                        >
                          <f.icon className="mx-auto h-5 w-5 text-foreground-muted" />
                          <div className="mt-2 truncate text-sm font-semibold">{f.value}</div>
                          <div className="text-xs text-foreground-muted">{f.label}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {s.secteurs.length > 0 && (
                    <div className="mt-6">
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
                    <p className="mt-6 whitespace-pre-wrap text-sm text-foreground-muted">{s.description}</p>
                  )}

                  <SessionRsvpPanel
                    sessionId={s.id}
                    currentUser={currentUser}
                    canParticipate={isVerifiedMember(session)}
                    hasChpRole={hasChpRole}
                    hasLeoRole={hasLeoRole}
                    sessionRegion={s.region}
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
