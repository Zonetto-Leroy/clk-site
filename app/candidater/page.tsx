import Link from "next/link";
import { getSession, isVerifiedMember } from "@/lib/auth";
import { DEPARTMENT_NAMES, OPEN_DEPARTMENTS, type DepartmentCode } from "@/lib/departments";
import GalleryBanner from "../components/GalleryBanner";
import CandidatureClkForm from "./CandidatureClkForm";

const DISCORD_INVITE_URL = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL || "#";

const DEPARTMENT_DESCRIPTIONS: Record<DepartmentCode, string> = {
  CHP: "Patrouille et contrôle du réseau routier de l'État, interventions sur autoroutes et grands axes.",
  LAPD: "Patrouilles urbaines, maintien de l'ordre et interventions au sein de la ville de Los Angeles.",
  LASD: "Sécurité à l'échelle du comté, unités spécialisées et gestion des zones hors juridiction LAPD.",
  LAFD: "Secours à personne et lutte contre les incendies à l'intérieur de la ville de Los Angeles.",
  DISPATCH: "Réception des appels d'urgence, coordination radio et répartition des unités sur le terrain.",
  AMR: "Prise en charge médicale d'urgence, soins aux blessés et transport des patients vers l'hôpital.",
};

const DEPARTMENTS = (Object.keys(DEPARTMENT_NAMES) as DepartmentCode[]).map((code) => ({
  code,
  desc: `${DEPARTMENT_NAMES[code]} — ${DEPARTMENT_DESCRIPTIONS[code]}`,
  open: OPEN_DEPARTMENTS.includes(code),
}));

export default async function CandidaterPage() {
  const session = await getSession();
  const verified = isVerifiedMember(session);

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
          {verified
            ? "Voici les services qui sont disponibles :"
            : "Cette candidature te permet de devenir Membre CLK, l'étape indispensable avant de pouvoir postuler à un service précis (police, secours, dispatch...)."}
        </p>
      </div>

      {!verified ? (
        <div className="mx-auto max-w-2xl">
          {!session ? (
            <div className="rounded-xl border border-border bg-background-elevated p-8 text-center">
              <p className="text-foreground-muted">Connecte-toi avec Discord pour soumettre ta candidature.</p>
              <Link
                href="/api/auth/discord/login"
                className="mt-4 inline-block rounded-full bg-clk-danger px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              >
                Se connecter avec Discord
              </Link>
            </div>
          ) : (
            <CandidatureClkForm />
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {DEPARTMENTS.map((dept) => (
            <div
              key={dept.code}
              className="flex flex-col rounded-xl border border-border bg-background-elevated p-6"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold">{dept.code}</h2>
                {!dept.open && (
                  <span className="rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-foreground-muted">
                    Free Access
                  </span>
                )}
              </div>
              <p className="mt-2 flex-1 text-sm text-foreground-muted">{dept.desc}</p>
              {dept.open && (
                <Link
                  href={`/recrutement-services?department=${dept.code}`}
                  className="mt-4 inline-block text-sm font-semibold text-clk-danger hover:underline"
                >
                  Postuler en ligne →
                </Link>
              )}
            </div>
          ))}

          <div className="col-span-full mt-4 rounded-xl border border-border bg-background-elevated p-8 text-center">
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
      )}
    </div>
  );
}
