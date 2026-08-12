import { redirect } from "next/navigation";
import { getSession, isStaff } from "@/lib/auth";
import { fetchAbsentStaffMembers } from "@/lib/discord";

export default async function StaffAbsencesPage() {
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

  const absentMembers = process.env.ABSENT_ROLE_ID ? await fetchAbsentStaffMembers() : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="mb-10">
        <span className="inline-flex items-center rounded-full border border-clk-primary/40 bg-clk-primary/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-clk-primary">
          Équipe CLK
        </span>
        <h1 className="mt-4 font-display text-3xl font-semibold uppercase tracking-wide">Absences</h1>
        <p className="mt-2 text-foreground-muted">
          Membres du staff actuellement marqués absents (rôle Discord &quot;Staff absent&quot;).
        </p>
      </div>

      {absentMembers === null ? (
        <div className="rounded-2xl border border-border bg-background-elevated p-6">
          <p className="text-sm text-foreground-muted">
            Section non configurée — <code>ABSENT_ROLE_ID</code> doit être renseigné.
          </p>
        </div>
      ) : absentMembers.length === 0 ? (
        <div className="rounded-2xl border border-border bg-background-elevated p-6 text-center">
          <p className="text-sm text-foreground-muted">Aucune absence en cours — tout le monde est disponible.</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {absentMembers.map((member) => (
            <div
              key={member.id}
              className="flex items-center gap-3 rounded-xl border border-border bg-background-elevated p-3"
            >
              {member.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={member.avatarUrl} alt="" className="h-10 w-10 rounded-full" />
              ) : (
                <span className="h-10 w-10 rounded-full bg-clk-primary" />
              )}
              <div className="min-w-0 truncate text-sm font-medium">{member.displayName}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
