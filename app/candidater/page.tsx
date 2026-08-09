import Link from "next/link";
import { UserPlus } from "lucide-react";

const DISCORD_INVITE_URL = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL || "#";

const DEPARTMENTS = [
  { name: "LAPD", desc: "Los Angeles Police Department — patrouilles et maintien de l'ordre dans la ville.", police: true },
  { name: "LASD", desc: "Los Angeles Sheriff's Department — sécurité du comté et unités spécialisées.", police: true },
  { name: "CHP", desc: "California Highway Patrol — patrouille et contrôle du réseau routier de l'État.", police: true },
  { name: "LAFD", desc: "Los Angeles Fire Department — secours et incendies dans la ville.", police: false },
  { name: "LA(CO)FD", desc: "Los Angeles County Fire Department — secours et incendies à l'échelle du comté.", police: false },
];

export default function CandidaterPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <div className="mb-12 text-center">
        <span className="inline-flex items-center rounded-full border border-clk-danger/40 bg-clk-danger/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-clk-danger">
          Rejoindre l&apos;équipe
        </span>
        <h1 className="mt-4 font-display text-3xl font-semibold uppercase tracking-wide">
          Candidater à California Law Keepers
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-foreground-muted">
          California Law Keepers recrute dans plusieurs départements. Les services de police
          (LAPD, LASD, CHP) candidatent directement en ligne ; les autres départements passent
          par un ticket Discord.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {DEPARTMENTS.map((dept) => (
          <div
            key={dept.name}
            className="flex flex-col rounded-xl border border-border bg-background-elevated p-6"
          >
            <h2 className="font-display text-lg font-semibold">{dept.name}</h2>
            <p className="mt-2 flex-1 text-sm text-foreground-muted">{dept.desc}</p>
            {dept.police && (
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
          Autres départements
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-foreground-muted">
          Pour LAFD et LA(CO)FD, les candidatures se font par ticket sur le serveur Discord, dans
          la catégorie <span className="text-foreground">Recrutement</span>.
        </p>
        <a
          href={DISCORD_INVITE_URL}
          target="_blank"
          rel="noreferrer"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-clk-danger px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
        >
          <UserPlus className="h-4 w-4" strokeWidth={2} />
          Ouvrir un ticket sur Discord
        </a>
      </div>
    </div>
  );
}
