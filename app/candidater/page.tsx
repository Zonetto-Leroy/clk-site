import Link from "next/link";
import GalleryBanner from "../components/GalleryBanner";

const DISCORD_INVITE_URL = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL || "#";

const DEPARTMENTS = [
  { name: "CHP", desc: "California Highway Patrol — patrouille et contrôle du réseau routier de l'État.", open: true },
  { name: "LAPD", desc: "Los Angeles Police Department — patrouilles et maintien de l'ordre dans la ville.", open: false },
  { name: "LASD", desc: "Los Angeles Sheriff's Department — sécurité du comté et unités spécialisées.", open: false },
  { name: "LAFD", desc: "Los Angeles Fire Department — secours et incendies dans la ville.", open: false },
  { name: "LA(CO)FD", desc: "Los Angeles County Fire Department — secours et incendies à l'échelle du comté.", open: false },
];

export default function CandidaterPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <GalleryBanner className="mb-8" />
      <div className="mb-12 text-center">
        <span className="inline-flex items-center rounded-full border border-clk-danger/40 bg-clk-danger/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-clk-danger">
          Rejoindre l&apos;équipe
        </span>
        <h1 className="mt-4 font-display text-3xl font-semibold uppercase tracking-wide">
          Candidater à California Law Keepers
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-foreground-muted">
          Seul le <span className="text-foreground">CHP</span> recrute actuellement. Les autres
          départements sont à whitelist complète pour le moment.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {DEPARTMENTS.map((dept) => (
          <div
            key={dept.name}
            className="flex flex-col rounded-xl border border-border bg-background-elevated p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold">{dept.name}</h2>
              {!dept.open && (
                <span className="rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-foreground-muted">
                  Free Access
                </span>
              )}
            </div>
            <p className="mt-2 flex-1 text-sm text-foreground-muted">{dept.desc}</p>
            {dept.open && (
              <Link
                href="/recrutement-services"
                className="mt-4 inline-block text-sm font-semibold text-clk-danger hover:underline"
              >
                Postuler en ligne →
              </Link>
            )}
          </div>
        ))}
      </div>

      <div className="mt-12 rounded-xl border border-border bg-background-elevated p-8 text-center">
        <h2 className="font-display text-lg font-semibold uppercase tracking-wide">
          Whitelist complète ailleurs ?
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-foreground-muted">
          Rejoins le Discord pour être informé dès qu&apos;un autre département rouvre ses
          candidatures.
        </p>
        <a
          href={DISCORD_INVITE_URL}
          target="_blank"
          rel="noreferrer"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-clk-danger px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
        >
          Rejoindre le Discord
        </a>
      </div>
    </div>
  );
}
