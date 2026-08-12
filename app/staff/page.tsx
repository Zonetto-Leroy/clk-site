import Link from "next/link";
import { redirect } from "next/navigation";
import { MessageSquare, CalendarDays, UserX, ServerCog, ScrollText, BookOpen, type LucideIcon } from "lucide-react";
import { getSession, isStaff } from "@/lib/auth";
import {
  fetchChannelMessages,
  fetchChannelName,
  fetchGuildRoles,
  fetchMemberDisplayNameById,
  fetchStaffMembers,
  roleColorToHex,
} from "@/lib/discord";
import { extractMentionIds, renderDiscordContent } from "@/lib/discordMarkup";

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

const QUICK_LINKS: { title: string; href: string; icon: LucideIcon }[] = [
  { title: "Messagerie", href: "/staff/messagerie", icon: MessageSquare },
  { title: "Sessions RP", href: "/staff/sessions", icon: CalendarDays },
  { title: "Absences", href: "/staff/absences", icon: UserX },
  { title: "txAdmin", href: "/staff/txadmin", icon: ServerCog },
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

  // Résout les mentions de salon/membre présentes dans le contenu brut des annonces,
  // pour ne plus afficher de <#id>/<@id> tels quels (voir lib/discordMarkup.tsx).
  const mentionIds = announcements.reduce(
    (acc, msg) => {
      const { channelIds, userIds } = extractMentionIds(msg.content);
      channelIds.forEach((id) => acc.channelIds.add(id));
      userIds.forEach((id) => acc.userIds.add(id));
      return acc;
    },
    { channelIds: new Set<string>(), userIds: new Set<string>() }
  );
  const [channelNamePairs, userNamePairs] = await Promise.all([
    Promise.all([...mentionIds.channelIds].map(async (id) => [id, await fetchChannelName(id)] as const)),
    Promise.all([...mentionIds.userIds].map(async (id) => [id, await fetchMemberDisplayNameById(id)] as const)),
  ]);
  const markupCtx = {
    roleById,
    channelNameById: new Map(channelNamePairs.filter(([, name]) => name).map(([id, name]) => [id, name!])),
    userNameById: new Map(userNamePairs.filter(([, name]) => name).map(([id, name]) => [id, name!])),
  };

  const rankGroups = STAFF_RANK_ROLE_IDS.map((roleId) => ({
    role: roleById.get(roleId),
    members: staffMembers.filter((m) => m.roleIds.includes(roleId)),
  })).filter((g) => g.role && g.members.length > 0);

  const rankedIds = new Set(rankGroups.flatMap((g) => g.members.map((m) => m.id)));
  const unranked = staffMembers.filter((m) => !rankedIds.has(m.id));

  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <div className="mb-8 flex flex-col gap-6 rounded-2xl border border-border bg-background-elevated p-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          {session.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={session.avatarUrl} alt="" className="h-14 w-14 rounded-full" />
          ) : (
            <div className="h-14 w-14 rounded-full bg-clk-primary" />
          )}
          <div>
            <span className="inline-flex items-center rounded-full border border-clk-primary/40 bg-clk-primary/10 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-widest text-clk-primary">
              Équipe CLK
            </span>
            <h1 className="mt-2 font-display text-2xl font-semibold uppercase tracking-wide">
              {session.displayName}
            </h1>
            {session.topRole && (
              <p className="text-sm" style={{ color: session.topRole.color }}>
                {session.topRole.name}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {QUICK_LINKS.map(({ title, href, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex flex-col items-center gap-2 rounded-xl border border-border bg-background-elevated p-4 text-center transition-all duration-150 hover:border-clk-danger/60 hover:shadow-sm"
          >
            <Icon className="h-5 w-5 text-clk-danger" strokeWidth={1.75} />
            <span className="text-sm font-medium">{title}</span>
          </Link>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-8">
          <section>
            <h2 className="font-display text-lg font-semibold uppercase tracking-wide">Annonces</h2>
            <p className="mt-1 text-xs text-foreground-muted">
              Reprises automatiquement du salon #annonces — poste normalement là-bas pour publier ici.
            </p>
            {announcements.length > 0 ? (
              <div className="mt-4 space-y-3">
                {announcements.map((msg) => (
                  <div key={msg.id} className="rounded-xl border border-border bg-background-elevated p-5">
                    <div className="flex items-center gap-2 text-xs text-foreground-muted">
                      {msg.authorAvatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={msg.authorAvatarUrl} alt="" className="h-6 w-6 rounded-full" />
                      ) : (
                        <span className="h-6 w-6 rounded-full bg-clk-primary" />
                      )}
                      <span className="font-medium text-foreground">{msg.authorName}</span>
                      <span>
                        {new Date(msg.timestamp).toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <div className="mt-3 text-sm leading-relaxed">{renderDiscordContent(msg.content, markupCtx)}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-border bg-background-elevated p-6 text-sm text-foreground-muted">
                Aucune annonce pour le moment.
              </div>
            )}
          </section>
        </div>

        <div className="space-y-8">
          <section>
            <h2 className="font-display text-lg font-semibold uppercase tracking-wide">Équipe actuelle</h2>
            <div className="mt-4 space-y-5">
              {rankGroups.map(({ role, members }) => (
                <div key={role!.id} className="border-l-2 pl-3" style={{ borderColor: roleColorToHex(role!.color) }}>
                  <h3 className="text-xs font-semibold uppercase tracking-wide" style={{ color: roleColorToHex(role!.color) }}>
                    {role!.name}
                  </h3>
                  <div className="mt-2 space-y-1.5">
                    {members.map((m) => (
                      <div key={m.id} className="flex items-center gap-2 text-sm">
                        {m.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={m.avatarUrl} alt="" className="h-6 w-6 rounded-full" />
                        ) : (
                          <span className="h-6 w-6 rounded-full bg-clk-primary" />
                        )}
                        <span className="truncate">{m.displayName}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {unranked.length > 0 && (
                <div className="border-l-2 border-border pl-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground-muted">Équipe CLK</h3>
                  <div className="mt-2 space-y-1.5">
                    {unranked.map((m) => (
                      <div key={m.id} className="flex items-center gap-2 text-sm">
                        {m.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={m.avatarUrl} alt="" className="h-6 w-6 rounded-full" />
                        ) : (
                          <span className="h-6 w-6 rounded-full bg-clk-primary" />
                        )}
                        <span className="truncate">{m.displayName}</span>
                      </div>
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

          <section>
            <h2 className="font-display text-lg font-semibold uppercase tracking-wide">Ressources</h2>
            <div className="mt-4 space-y-2">
              <div className="flex items-center gap-3 rounded-xl border border-border bg-background-elevated p-4">
                <ScrollText className="h-5 w-5 shrink-0 text-foreground-muted" />
                <div>
                  <p className="text-sm font-medium">Règlement interne</p>
                  <p className="text-xs text-foreground-muted">Contenu à venir</p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-border bg-background-elevated p-4">
                <BookOpen className="h-5 w-5 shrink-0 text-foreground-muted" />
                <div>
                  <p className="text-sm font-medium">Guides RP</p>
                  <p className="text-xs text-foreground-muted">Contenu à venir</p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
