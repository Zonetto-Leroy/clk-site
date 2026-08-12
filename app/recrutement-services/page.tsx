import Link from "next/link";
import { getSession } from "@/lib/auth";
import GalleryBanner from "../components/GalleryBanner";
import RecruitmentForm from "./RecruitmentForm";

export default async function RecrutementServicesPage() {
  const session = await getSession();

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <GalleryBanner className="mb-8" />
      <div className="mb-8 text-center">
        <span className="inline-flex items-center rounded-full border border-clk-danger/40 bg-clk-danger/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-clk-danger">
          CHP
        </span>
        <h1 className="mt-4 font-display text-3xl font-semibold uppercase tracking-wide">
          Recrutement Services
        </h1>
        <p className="mt-3 text-foreground-muted">
          Candidature pour rejoindre le California Highway Patrol. Les autres services de police
          sont actuellement à whitelist complète.
        </p>
      </div>

      {session ? (
        <RecruitmentForm />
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
