import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function ProfilPage() {
  const session = await getSession();
  if (!session) redirect("/api/auth/discord/login");

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-border bg-background-elevated p-8">
        <div className="flex items-center gap-4">
          {session.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={session.avatarUrl} alt="" className="h-16 w-16 rounded-full" />
          ) : (
            <div className="h-16 w-16 rounded-full bg-clk-primary" />
          )}
          <div>
            <h1 className="font-display text-2xl font-semibold">{session.username}</h1>
            <p className="text-sm text-foreground-muted">ID Discord : {session.discordId}</p>
          </div>
        </div>

        <div className="mt-8 border-t border-border pt-6">
          {!session.isMember && (
            <p className="rounded-lg border border-clk-danger/40 bg-clk-danger/10 px-4 py-3 text-sm text-clk-danger">
              Tu n&apos;es pas (encore) membre du serveur California Law Keepers.
            </p>
          )}

          {session.isMember && session.topRole && (
            <>
              <p className="text-sm uppercase tracking-wide text-foreground-muted">Grade actuel</p>
              <p
                className="mt-1 font-display text-3xl font-bold"
                style={{ color: session.topRole.color }}
              >
                {session.topRole.name}
              </p>
            </>
          )}

          {session.isMember && !session.topRole && (
            <p className="text-foreground-muted">
              Tu es membre du serveur, mais aucun rôle particulier ne t&apos;est encore attribué.
            </p>
          )}

          {session.isMember && session.roles.length > 1 && (
            <div className="mt-6">
              <p className="text-sm uppercase tracking-wide text-foreground-muted">Tous tes rôles</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {session.roles.map((role) => (
                  <span
                    key={role.id}
                    className="rounded-full border px-3 py-1 text-xs font-medium"
                    style={{ borderColor: role.color, color: role.color }}
                  >
                    {role.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <a
          href="/api/auth/logout"
          className="mt-8 inline-block text-sm text-foreground-muted underline underline-offset-4 hover:text-foreground"
        >
          Se déconnecter
        </a>
      </div>
    </div>
  );
}
