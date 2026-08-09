import { fetchSessionAnnouncements } from "@/lib/discord";

const SESSIONS_CHANNEL_ID = process.env.SESSIONS_CHANNEL_ID;

/** Convertit le markdown Discord basique (**gras**) en JSX, sans dépendance externe. */
function renderMarkdown(text: string) {
  return text.split("\n").map((line, i) => (
    <p key={i} className={line ? "" : "h-2"}>
      {line.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={j} className="text-foreground">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <span key={j}>{part}</span>
        )
      )}
    </p>
  ));
}

export default async function SessionsPage() {
  const sessions = SESSIONS_CHANNEL_ID ? await fetchSessionAnnouncements(SESSIONS_CHANNEL_ID, 10) : [];

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="mb-10 text-center">
        <h1 className="font-display text-3xl font-semibold uppercase tracking-wide">
          Sessions RP
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-foreground-muted">
          Les prochaines sessions organisées par l&apos;équipe CLK.
        </p>
      </div>

      {sessions.length > 0 ? (
        <div className="space-y-4">
          {sessions.map((session) => (
            <div key={session.id} className="rounded-xl border border-border bg-background-elevated p-6">
              <h2 className="font-display text-base font-semibold uppercase tracking-wide">
                {session.title}
              </h2>
              <div className="mt-3 text-sm text-foreground-muted">
                {renderMarkdown(session.description)}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-background-elevated p-8 text-center text-sm text-foreground-muted">
          Aucune session prévue pour le moment. Rejoins le Discord pour être informé dès qu&apos;une
          session est annoncée.
        </div>
      )}
    </div>
  );
}
