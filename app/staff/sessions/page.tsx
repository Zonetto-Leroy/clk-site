import { redirect } from "next/navigation";
import { getSession, isStaff } from "@/lib/auth";
import { fetchSessionAnnouncements } from "@/lib/discord";
import { getRsvps } from "@/lib/sessionRsvp";
import { parseSessionDescription } from "@/lib/parseSessionDescription";
import DeleteSessionButton from "@/app/components/DeleteSessionButton";
import SessionCreateForm from "./SessionCreateForm";

const SESSIONS_CHANNEL_ID = process.env.SESSIONS_CHANNEL_ID;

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

  const sessions = SESSIONS_CHANNEL_ID ? await fetchSessionAnnouncements(SESSIONS_CHANNEL_ID, 30) : [];
  const history = await Promise.all(
    sessions.map(async (s) => {
      const rsvps = await getRsvps(s.id);
      const { fields } = parseSessionDescription(s.description);
      const dateLabel = fields.find((f) => f.label.toLowerCase() === "date")?.value ?? null;
      const regionLabel = fields.find((f) => f.label.toLowerCase() === "région")?.value ?? null;
      return {
        id: s.id,
        title: s.title,
        dateLabel,
        regionLabel,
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
          Crée une nouvelle session (publiée directement sur Discord) et consulte l&apos;historique.
        </p>
      </div>

      <SessionCreateForm />

      <section className="mt-10">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-foreground-muted">
          Historique ({history.length})
        </h2>
        {history.length > 0 ? (
          <div className="space-y-2">
            {history.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-border bg-background-elevated p-4 transition-colors duration-150 hover:border-clk-primary/40"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">{s.title}</div>
                  <div className="text-xs text-foreground-muted">
                    {s.dateLabel}
                    {s.regionLabel && ` · ${s.regionLabel}`}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3 text-xs font-medium">
                  <span className="text-clk-success">
                    {s.present} présent{s.present > 1 ? "s" : ""}
                  </span>
                  <span className="text-foreground-muted">
                    {s.absent} absent{s.absent > 1 ? "s" : ""}
                  </span>
                  <DeleteSessionButton sessionId={s.id} title={s.title} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-foreground-muted">Aucune session pour le moment.</p>
        )}
      </section>
    </div>
  );
}
