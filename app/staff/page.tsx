import { redirect } from "next/navigation";
import { getSession, isStaff } from "@/lib/auth";

export default async function StaffPage() {
  const session = await getSession();
  if (!session) redirect("/api/auth/discord/login");

  if (!isStaff(session)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
        <h1 className="font-display text-3xl font-semibold uppercase tracking-wide">Accès réservé</h1>
        <p className="mt-4 text-foreground-muted">
          Cette section est réservée à l&apos;équipe CLK. Si tu penses que c&apos;est une erreur,
          contacte un responsable sur le Discord.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <div className="mb-10">
        <span className="inline-flex items-center rounded-full border border-clk-primary/40 bg-clk-primary/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-clk-primary">
          Équipe CLK
        </span>
        <h1 className="mt-4 font-display text-3xl font-semibold uppercase tracking-wide">
          Espace Staff
        </h1>
        <p className="mt-2 text-foreground-muted">
          Connecté en tant que <span className="text-foreground">{session.username}</span>
          {session.topRole && (
            <>
              {" "}
              — <span style={{ color: session.topRole.color }}>{session.topRole.name}</span>
            </>
          )}
        </p>
      </div>

      <section className="mb-8">
        <h2 className="font-display text-lg font-semibold uppercase tracking-wide">Annonces</h2>
        <div className="mt-4 rounded-xl border border-border bg-background-elevated p-6 text-sm text-foreground-muted">
          Aucune annonce pour le moment.
        </div>
      </section>

      <section className="mb-8">
        <h2 className="font-display text-lg font-semibold uppercase tracking-wide">
          Règlement interne
        </h2>
        <div className="mt-4 rounded-xl border border-border bg-background-elevated p-6 text-sm text-foreground-muted">
          Contenu à venir.
        </div>
      </section>

      <section className="mb-8">
        <h2 className="font-display text-lg font-semibold uppercase tracking-wide">Guides RP</h2>
        <div className="mt-4 rounded-xl border border-border bg-background-elevated p-6 text-sm text-foreground-muted">
          Contenu à venir.
        </div>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold uppercase tracking-wide">
          Liens utiles
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <a
            href="/reglement"
            className="rounded-xl border border-border bg-background-elevated p-4 text-sm font-medium transition-colors hover:border-clk-danger/60"
          >
            Règlement public
          </a>
          <a
            href={process.env.NEXT_PUBLIC_DISCORD_INVITE_URL || "#"}
            target="_blank"
            rel="noreferrer"
            className="rounded-xl border border-border bg-background-elevated p-4 text-sm font-medium transition-colors hover:border-clk-danger/60"
          >
            Serveur Discord
          </a>
        </div>
      </section>
    </div>
  );
}
