import type { DiscordRawEmbed } from "@/lib/discord";

function colorToHex(color?: number) {
  if (!color) return "#5b6472";
  return `#${color.toString(16).padStart(6, "0")}`;
}

export default function DiscordEmbedCard({ embed }: { embed: DiscordRawEmbed }) {
  return (
    <div
      className="overflow-hidden rounded-lg border-l-4 bg-background-elevated p-4"
      style={{ borderLeftColor: colorToHex(embed.color) }}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          {embed.author && (
            <div className="mb-2 flex items-center gap-2 text-sm font-medium">
              {embed.author.icon_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={embed.author.icon_url} alt="" className="h-5 w-5 rounded-full" />
              )}
              {embed.author.name}
            </div>
          )}

          {embed.title && <div className="font-display text-base font-semibold">{embed.title}</div>}

          {embed.description && (
            <p className="mt-1 whitespace-pre-wrap text-sm text-foreground-muted">{embed.description}</p>
          )}
        </div>

        {embed.thumbnail?.url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={embed.thumbnail.url}
            alt=""
            className="h-16 w-16 shrink-0 rounded-md object-cover"
          />
        )}
      </div>

      {embed.fields && embed.fields.length > 0 && (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {embed.fields.map((field, i) => (
            <div key={i} className={field.inline ? "" : "sm:col-span-2"}>
              <div className="text-xs font-semibold uppercase tracking-wide text-foreground-muted">
                {field.name}
              </div>
              <div className="whitespace-pre-wrap text-sm">{field.value}</div>
            </div>
          ))}
        </div>
      )}

      {embed.image?.url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={embed.image.url}
          alt=""
          className="mt-3 max-h-80 w-full rounded-md object-cover"
        />
      )}

      {(embed.footer?.text || embed.timestamp) && (
        <div className="mt-3 flex items-center gap-2 text-xs text-foreground-muted">
          {embed.footer?.icon_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={embed.footer.icon_url} alt="" className="h-4 w-4 rounded-full" />
          )}
          {embed.footer?.text}
          {embed.footer?.text && embed.timestamp && " • "}
          {embed.timestamp &&
            new Date(embed.timestamp).toLocaleString("fr-FR", {
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })}
        </div>
      )}
    </div>
  );
}
