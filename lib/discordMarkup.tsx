import type { ReactNode } from "react";
import type { DiscordRoleDef } from "./discord";

export type MarkupContext = {
  roleById: Map<string, DiscordRoleDef>;
  channelNameById: Map<string, string>;
  userNameById: Map<string, string>;
};

// Groupes (par position, TS n'autorise les groupes nommés qu'à partir de target ES2018) :
// 1=texte gras 2=id salon 3=id rôle 4=id membre 5=nom emoji 6=id emoji 7=@everyone/@here
const TOKEN_RE = /\*\*([^*]+)\*\*|<#(\d+)>|<@&(\d+)>|<@!?(\d+)>|<a?:(\w+):(\d+)>|(@everyone|@here)/g;

/** Extrait les IDs de salons/membres mentionnés dans un texte Discord brut, à résoudre en amont. */
export function extractMentionIds(content: string): { channelIds: string[]; userIds: string[] } {
  const channelIds = new Set<string>();
  const userIds = new Set<string>();
  for (const match of content.matchAll(TOKEN_RE)) {
    if (match[2]) channelIds.add(match[2]);
    if (match[4]) userIds.add(match[4]);
  }
  return { channelIds: [...channelIds], userIds: [...userIds] };
}

function renderInline(text: string, ctx: MarkupContext, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let key = 0;

  for (const match of text.matchAll(TOKEN_RE)) {
    const [full, boldText, channelId, roleId, userId, emojiName, emojiId, everyone] = match;
    if (match.index! > lastIndex) nodes.push(text.slice(lastIndex, match.index));

    if (boldText !== undefined) {
      nodes.push(<strong key={`${keyPrefix}-${key++}`}>{boldText}</strong>);
    } else if (channelId !== undefined) {
      nodes.push(
        <span key={`${keyPrefix}-${key++}`} className="font-medium text-clk-primary">
          #{ctx.channelNameById.get(channelId) ?? "salon"}
        </span>
      );
    } else if (roleId !== undefined) {
      const role = ctx.roleById.get(roleId);
      nodes.push(
        <span
          key={`${keyPrefix}-${key++}`}
          className="font-medium"
          style={role ? { color: `#${role.color.toString(16).padStart(6, "0")}` } : undefined}
        >
          @{role?.name ?? "rôle"}
        </span>
      );
    } else if (userId !== undefined) {
      nodes.push(
        <span key={`${keyPrefix}-${key++}`} className="font-medium text-clk-primary">
          @{ctx.userNameById.get(userId) ?? "membre"}
        </span>
      );
    } else if (emojiId !== undefined) {
      nodes.push(
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={`${keyPrefix}-${key++}`}
          src={`https://cdn.discordapp.com/emojis/${emojiId}.png?size=32`}
          alt={`:${emojiName}:`}
          className="inline h-5 w-5 align-text-bottom"
        />
      );
    } else if (everyone !== undefined) {
      nodes.push(
        <span key={`${keyPrefix}-${key++}`} className="rounded bg-clk-primary/10 px-1 font-medium text-clk-primary">
          {everyone}
        </span>
      );
    }

    lastIndex = match.index! + full.length;
  }

  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}

/** Rend un message Discord brut (gras, citations, mentions de salon/rôle/membre, emojis custom) en JSX. */
export function renderDiscordContent(content: string, ctx: MarkupContext): ReactNode {
  const lines = content.split("\n").filter((line) => line.trim().length > 0);

  return (
    <div className="space-y-2">
      {lines.map((line, i) => {
        const isQuote = line.startsWith(">");
        const body = isQuote ? line.replace(/^>\s?/, "") : line;
        const inline = renderInline(body, ctx, String(i));
        return isQuote ? (
          <div key={i} className="border-l-2 border-clk-primary/30 pl-3 text-foreground-muted">
            {inline}
          </div>
        ) : (
          <p key={i}>{inline}</p>
        );
      })}
    </div>
  );
}
