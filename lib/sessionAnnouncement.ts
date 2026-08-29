import type { DiscordEmbed } from "./discord";
import type { SiteSession } from "./sessions";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://clk-site.vercel.app";

/** Embed pointeur posté (puis édité) sur Discord — le détail complet vit sur le site. */
export function buildSessionAnnouncementEmbed(
  session: Pick<SiteSession, "title" | "date" | "heure" | "secteurs">
): DiscordEmbed {
  return {
    title: "📢 Nouvelle session RP publiée",
    description: `**${session.title}**\n${session.date}${session.heure ? ` — ${session.heure}` : ""}\n\nInscris-toi directement sur le site : [${SITE_URL.replace(/^https?:\/\//, "")}/sessions](${SITE_URL}/sessions)`,
    url: `${SITE_URL}/sessions`,
    color: 0x0a1f44,
    thumbnail: { url: `${SITE_URL}/logo.png` },
    fields:
      session.secteurs.length > 0
        ? [{ name: "🗺️ Secteurs de patrouille", value: session.secteurs.join(", ") }]
        : undefined,
    footer: { text: "California Law Keepers", icon_url: `${SITE_URL}/logo.png` },
    timestamp: new Date().toISOString(),
  };
}
