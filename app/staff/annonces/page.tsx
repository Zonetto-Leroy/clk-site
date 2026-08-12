import { redirect } from "next/navigation";
import { getSession, isStaff } from "@/lib/auth";
import { fetchResolvedAnnouncements } from "@/lib/announcements";
import { renderDiscordContent } from "@/lib/discordMarkup";

export default async function StaffAnnoncesPage() {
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

  const { announcements, markupCtx } = await fetchResolvedAnnouncements(20);

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="mb-10">
        <span className="inline-flex items-center rounded-full border border-clk-primary/40 bg-clk-primary/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-clk-primary">
          Équipe CLK
        </span>
        <h1 className="mt-4 font-display text-3xl font-semibold uppercase tracking-wide">Annonces</h1>
        <p className="mt-2 text-foreground-muted">
          Reprises automatiquement du salon #annonces — poste normalement là-bas pour publier ici.
        </p>
      </div>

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
