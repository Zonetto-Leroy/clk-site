import { redirect } from "next/navigation";
import { getSession, isVerifiedMember } from "@/lib/auth";
import { DEPARTMENT_NAMES, OPEN_DEPARTMENTS, isDepartmentCode } from "@/lib/departments";
import GalleryBanner from "../components/GalleryBanner";
import RecruitmentForm from "./RecruitmentForm";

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
  // Réservé aux membres CLK vérifiés — les autres sont renvoyés vers la candidature
  // WL générale, ils ne doivent pas voir les services disponibles avant ça.
  if (!isVerifiedMember(session)) redirect("/candidater");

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

      <RecruitmentForm department={department} />
    </div>
  );
}
