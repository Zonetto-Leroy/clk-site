import Link from "next/link";
import PageHeader from "@/app/components/PageHeader";
import { getSession, isStaff, isVerifiedMember } from "@/lib/auth";
import { listPropositions } from "@/lib/propositions";
import PropositionForm from "./PropositionForm";

export default async function PropositionsPage() {
  const session = await getSession();
  const allowed = isVerifiedMember(session) || isStaff(session);
  const propositions = allowed ? await listPropositions() : null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <PageHeader
        eyebrow="Version 1.2"
        title="Propositions"
        description={
          <>
            Cette page sert aux <strong className="font-medium text-foreground">changements et propositions pour la v1.2</strong> du
            serveur. Une idée ou une correction à signaler ? Envoie-la à l&apos;équipe CLK.
          </>
        }
      />

      {!allowed ? (
        <div className="rounded-xl border border-border bg-background-elevated p-8 text-center">
          <p className="text-foreground-muted">
            {session
              ? "Les propositions sont réservées aux membres CLK."
              : "Connecte-toi avec Discord pour voir et envoyer des propositions."}
          </p>
          <Link
            href={session ? "/candidater" : "/api/auth/discord/login"}
            className="mt-4 inline-block rounded-full bg-clk-action px-6 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            {session ? "Candidater" : "Se connecter avec Discord"}
          </Link>
        </div>
      ) : (
        <>
          <PropositionForm />

          <h2 className="mb-4 mt-12 font-display text-lg font-medium uppercase tracking-wide">
            Propositions envoyées
          </h2>
          {!propositions ? (
            <p className="text-sm text-foreground-muted">Les propositions sont indisponibles pour le moment.</p>
          ) : propositions.length === 0 ? (
            <p className="text-sm text-foreground-muted">Aucune proposition pour le moment.</p>
          ) : (
            <ul className="space-y-4">
              {propositions.map((p) => (
                <li key={p.id} className="rounded-xl border border-border bg-background-elevated p-6">
                  <h3 className="break-words font-semibold">{p.title || "Sans titre"}</h3>
                  <time dateTime={p.createdAt} className="text-xs text-foreground-muted">
                    {new Date(p.createdAt).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })}
                  </time>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm text-foreground-muted">{p.description}</p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
