import Link from "next/link";
import { redirect } from "next/navigation";
import {
  MessageSquare,
  CalendarDays,
  UserX,
  ServerCog,
  ScrollText,
  BookOpen,
  Users,
  Radio,
  Rocket,
  TrendingUp,
  TrendingDown,
  Bot,
  type LucideIcon,
} from "lucide-react";
import { getSession, isStaff } from "@/lib/auth";
import { fetchGuildRoles, fetchGuildStats, fetchStaffMembers, roleColorToHex } from "@/lib/discord";
import { recordMemberSnapshot, getMemberDelta } from "@/lib/guildStats";
import changelogData from "@/lib/changelog.json";

type ChangelogEntry = { hash: string; date: string; message: string };
const changelog = changelogData as ChangelogEntry[];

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
  { title: "Annonces", href: "/staff/annonces", icon: ScrollText },
  { title: "Messagerie", href: "/staff/messagerie", icon: MessageSquare },
  { title: "Sessions RP", href: "/staff/sessions", icon: CalendarDays },
  { title: "Absences", href: "/staff/absences", icon: UserX },
  { title: "txAdmin", href: "/staff/txadmin", icon: ServerCog },
  { title: "Bot Discord", href: "/staff/bot", icon: Bot },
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

  const [staffMembers, guildRoles, guildStats] = await Promise.all([
    fetchStaffMembers(),
    fetchGuildRoles(),
    fetchGuildStats(),
  ]);
  const roleById = new Map(guildRoles.map((r) => [r.id, r]));

  let memberDelta: number | null = null;
  if (guildStats) {
    // Best-effort : n'empêche pas la page de s'afficher si Redis est indisponible.
    await recordMemberSnapshot(guildStats.memberCount).catch(() => {});
    memberDelta = await getMemberDelta(guildStats.memberCount, 7).catch(() => null);
  }

  const changelogByDate = new Map<string, ChangelogEntry[]>();
  for (const entry of changelog.slice(0, 10)) {
    if (!changelogByDate.has(entry.date)) changelogByDate.set(entry.date, []);
    changelogByDate.get(entry.date)!.push(entry);
  }
  const changelogGroups = [...changelogByDate.entries()];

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

      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-5">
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
            <h2 className="font-display text-lg font-semibold uppercase tracking-wide">Statistiques Discord</h2>
            {guildStats ? (
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-xl border border-border bg-background-elevated p-5 text-center">
                  <Users className="mx-auto h-5 w-5 text-foreground-muted" />
                  <div className="mt-2 text-2xl font-bold">{guildStats.memberCount.toLocaleString("fr-FR")}</div>
                  <div className="text-xs text-foreground-muted">Membres</div>
                </div>
                <div className="rounded-xl border border-border bg-background-elevated p-5 text-center">
                  <Radio className="mx-auto h-5 w-5 text-clk-success" />
                  <div className="mt-2 text-2xl font-bold">{guildStats.onlineCount.toLocaleString("fr-FR")}</div>
                  <div className="text-xs text-foreground-muted">En ligne</div>
                </div>
                <div className="rounded-xl border border-border bg-background-elevated p-5 text-center">
                  <Rocket className="mx-auto h-5 w-5 text-foreground-muted" />
                  <div className="mt-2 text-2xl font-bold">{guildStats.boostCount.toLocaleString("fr-FR")}</div>
                  <div className="text-xs text-foreground-muted">Boosts</div>
                </div>
                <div className="rounded-xl border border-border bg-background-elevated p-5 text-center">
                  {memberDelta !== null ? (
                    <>
                      {memberDelta >= 0 ? (
                        <TrendingUp className="mx-auto h-5 w-5 text-clk-success" />
                      ) : (
                        <TrendingDown className="mx-auto h-5 w-5 text-clk-danger" />
                      )}
                      <div className={`mt-2 text-2xl font-bold ${memberDelta >= 0 ? "text-clk-success" : "text-clk-danger"}`}>
                        {memberDelta >= 0 ? "+" : ""}
                        {memberDelta}
                      </div>
                    </>
                  ) : (
                    <>
                      <TrendingUp className="mx-auto h-5 w-5 text-foreground-muted" />
                      <div className="mt-2 text-2xl font-bold text-foreground-muted">—</div>
                    </>
                  )}
                  <div className="text-xs text-foreground-muted">7 derniers jours</div>
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-border bg-background-elevated p-6 text-sm text-foreground-muted">
                Statistiques indisponibles pour le moment.
              </div>
            )}
            {guildStats && memberDelta === null && (
              <p className="mt-2 text-xs text-foreground-muted">
                Pas encore assez d&apos;historique pour calculer la croissance — reviens dans quelques jours.
              </p>
            )}
          </section>

          {changelogGroups.length > 0 && (
            <section>
              <h2 className="font-display text-lg font-semibold uppercase tracking-wide">
                Dernières mises à jour du site
              </h2>
              <div className="mt-4 space-y-5">
                {changelogGroups.map(([date, entries]) => (
                  <div key={date} className="flex gap-4">
                    <div className="w-16 shrink-0 pt-0.5 text-xs font-semibold uppercase tracking-wide text-foreground-muted">
                      {new Date(date).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5 border-l border-border pl-4">
                      {entries.map((entry) => (
                        <p key={entry.hash} className="text-sm text-foreground-muted">
                          {entry.message}
                        </p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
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
