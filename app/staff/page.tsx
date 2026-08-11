import { redirect } from "next/navigation";
import { getSession, isStaff } from "@/lib/auth";
import { fetchChannelMessages, fetchGuildRoles, fetchStaffMembers, roleColorToHex } from "@/lib/discord";

// Rôles de grade, du plus élevé au plus bas — sert à regrouper l'équipe par rang.
// Un membre qui n'a aucun de ces rôles (juste EQUIPE CLK) tombe dans le groupe "Équipe CLK".
const STAFF_RANK_ROLE_IDS = [
  "1247199125150367835", // ODP | Organisateur de Projet
  "1535550752091537429", // GDP | Gestionnaire de Projet
  "1247199631448997908", // ADP | Adjoint De Projet
  "1494282147455041588", // ADM | Administrateur
  "1405488845885149255", // MD | Modérateur
  "1405073305370759309", // RC | Recruteur
];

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

  const announcementsChannelId = process.env.ANNOUNCEMENTS_CHANNEL_ID;
  const [staffMembers, guildRoles, announcements] = await Promise.all([
    fetchStaffMembers(),
    fetchGuildRoles(),
    announcementsChannelId ? fetchChannelMessages(announcementsChannelId, 5) : Promise.resolve([]),
  ]);
  const roleById = new Map(guildRoles.map((r) => [r.id, r]));

  const rankGroups = STAFF_RANK_ROLE_IDS.map((roleId) => ({
    role: roleById.get(roleId),
    members: staffMembers.filter((m) => m.roleIds.includes(roleId)),
  })).filter((g) => g.role && g.members.length > 0);

  const rankedIds = new Set(rankGroups.flatMap((g) => g.members.map((m) => m.id)));
  const unranked = staffMembers.filter((m) => !rankedIds.has(m.id));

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
        <h2 className="font-display text-lg font-semibold uppercase tracking-wide">
          Équipe actuelle
        </h2>
        <div className="mt-4 space-y-6">
          {rankGroups.map(({ role, members }) => (
            <div key={role!.id}>
              <h3
                className="text-sm font-semibold uppercase tracking-wide"
                style={{ color: roleColorToHex(role!.color) }}
              >
                {role!.name}
              </h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {members.map((m) => (
                  <span
                    key={m.id}
                    className="flex items-center gap-2 rounded-full border border-border bg-background-elevated py-1 pl-1 pr-3 text-sm"
                  >
                    {m.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.avatarUrl} alt="" className="h-6 w-6 rounded-full" />
                    ) : (
                      <span className="h-6 w-6 rounded-full bg-clk-primary" />
                    )}
                    {m.displayName}
                  </span>
                ))}
              </div>
            </div>
          ))}

          {unranked.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-foreground-muted">
                Équipe CLK
              </h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {unranked.map((m) => (
                  <span
                    key={m.id}
                    className="flex items-center gap-2 rounded-full border border-border bg-background-elevated py-1 pl-1 pr-3 text-sm"
                  >
                    {m.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.avatarUrl} alt="" className="h-6 w-6 rounded-full" />
                    ) : (
                      <span className="h-6 w-6 rounded-full bg-clk-primary" />
                    )}
                    {m.displayName}
                  </span>
                ))}
              </div>
            </div>
          )}

          {staffMembers.length === 0 && (
            <p className="text-sm text-foreground-muted">
              Impossible de récupérer la liste de l&apos;équipe pour le moment.
            </p>
          )}
        </div>
      </section>

      <section className="mb-8">
        <h2 className="font-display text-lg font-semibold uppercase tracking-wide">Annonces</h2>
        <p className="mt-1 text-xs text-foreground-muted">
          Reprises automatiquement du salon #annonces — poste normalement là-bas pour publier ici.
        </p>
        {announcements.length > 0 ? (
          <div className="mt-4 space-y-3">
            {announcements.map((msg) => (
              <div
                key={msg.id}
                className="rounded-xl border border-border bg-background-elevated p-4"
              >
                <div className="flex items-center gap-2 text-xs text-foreground-muted">
                  {msg.authorAvatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={msg.authorAvatarUrl} alt="" className="h-5 w-5 rounded-full" />
                  ) : (
                    <span className="h-5 w-5 rounded-full bg-clk-primary" />
                  )}
                  <span className="text-foreground">{msg.authorName}</span>
                  <span>
                    {new Date(msg.timestamp).toLocaleDateString("fr-FR", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm">{msg.content}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-border bg-background-elevated p-6 text-sm text-foreground-muted">
            Aucune annonce pour le moment.
          </div>
        )}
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
            href="/staff/messagerie"
            className="rounded-xl border border-border bg-background-elevated p-4 text-sm font-medium transition-colors hover:border-clk-danger/60"
          >
            💬 Messagerie de l&apos;équipe
          </a>
          <a
            href="/staff/txadmin"
            className="rounded-xl border border-border bg-background-elevated p-4 text-sm font-medium transition-colors hover:border-clk-danger/60"
          >
            🖥️ Serveur FiveM (txAdmin)
          </a>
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
