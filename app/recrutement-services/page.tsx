import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession, isVerifiedMember } from "@/lib/auth";
import { DEPARTMENT_NAMES, OPEN_DEPARTMENTS, isDepartmentCode } from "@/lib/departments";
import GalleryBanner from "../components/GalleryBanner";
import RecruitmentForm from "./RecruitmentForm";

const DISCORD_INVITE_URL = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL || "#";

export default async function RecrutementServicesPage({
  searchParams,
}: {
  searchParams: Promise<{ department?: string }>;
}) {
  const { department: requested } = await searchParams;
  const department =
    requested && isDepartmentCode(requested) && OPEN_DEPARTMENTS.includes(requested)
      ? requested
      : OPEN_DEPARTMENTS[0];

  if (!department) redirect("/candidater");

  const session = await getSession();

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <GalleryBanner className="mb-8" />
      <div className="mb-8 text-center">
        <span className="inline-flex items-center rounded-full border border-clk-danger/40 bg-clk-danger/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-clk-danger">
          {department}
        </span>
        <h1 className="mt-4 font-display text-3xl font-semibold uppercase tracking-wide">
          Recrutement {department}
        </h1>
        <p className="mt-3 text-foreground-muted">
          Candidature pour rejoindre le {DEPARTMENT_NAMES[department]}. Les autres services sont
          actuellement à whitelist complète.
        </p>
      </div>

      {session && isVerifiedMember(session) ? (
        <RecruitmentForm department={department} />
      ) : session ? (
        <div className="rounded-xl border border-border bg-background-elevated p-8 text-center">
          <p className="text-foreground-muted">
            Réservé aux membres CLK vérifiés. Si ce n&apos;est pas encore ton cas, ouvre un ticket
            <strong> Recrutement</strong> sur le Discord pour passer la whitelist générale du serveur.
          </p>
          <a
            href={DISCORD_INVITE_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-clk-danger px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            Ouvrir un ticket sur le Discord
          </a>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-background-elevated p-8 text-center">
          <p className="text-foreground-muted">
            Connecte-toi avec Discord pour soumettre ta candidature.
          </p>
          <Link
            href="/api/auth/discord/login"
            className="mt-4 inline-block rounded-full bg-clk-danger px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            Se connecter avec Discord
          </Link>
        </div>
      )}
    </div>
  );
}
