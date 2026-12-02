import { redirect } from "next/navigation";
import { getSession, isStaff } from "@/lib/auth";
import { fetchResolvedAnnouncements } from "@/lib/announcements";
import { renderDiscordContent } from "@/lib/discordMarkup";
import AccessDenied from "@/app/components/AccessDenied";
import PageHeader from "@/app/components/PageHeader";

export default async function StaffAnnoncesPage() {
  const session = await getSession();
  if (!session) redirect("/api/auth/discord/login");

  if (!isStaff(session)) {
    return (
      <AccessDenied>
          Cette section est réservée à l&apos;équipe CLK.
        </AccessDenied>
    );
  }

  const { announcements, markupCtx } = await fetchResolvedAnnouncements(20);

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <PageHeader
        align="left"
        eyebrow="Équipe CLK"
        eyebrowTone="accent"
        accent="county"
        title={<>Annonces</>}
        description={<>Reprises automatiquement du salon #annonces — poste normalement là-bas pour publier ici.</>}
        className="mb-10"
      />

      {announcements.length > 0 ? (
        <div className="space-y-3">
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
        <div className="rounded-xl border border-border bg-background-elevated p-6 text-sm text-foreground-muted">
          Aucune annonce pour le moment.
        </div>
      )}
    </div>
  );
}
