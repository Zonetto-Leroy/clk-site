import { fetchTwitchLiveStatus } from "@/lib/twitch";

export default async function LiveWidget() {
  const status = await fetchTwitchLiveStatus();
  if (!status || !status.isLive) return null;

  return (
    <div className="border-b border-border bg-background-elevated">
      <a
        href={`https://twitch.tv/${status.channelLogin}`}
        target="_blank"
        rel="noreferrer"
        className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-4 sm:px-6"
      >
        {status.thumbnailUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={status.thumbnailUrl} alt="" className="h-16 w-28 rounded-lg object-cover" />
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-clk-danger">
              <span className="h-1.5 w-1.5 rounded-full bg-clk-danger" />
              En direct
            </span>
            <span className="text-sm font-medium">{status.channelLogin}</span>
          </div>
          {status.title && <p className="mt-1 truncate text-sm text-foreground-muted">{status.title}</p>}
        </div>
      </a>
    </div>
  );
}
