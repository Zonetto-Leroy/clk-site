import { redirect } from "next/navigation";
import { getSession, isVerifiedMember } from "@/lib/auth";
import { DEPARTMENT_NAMES, OPEN_DEPARTMENTS, isDepartmentCode } from "@/lib/departments";
import GalleryBanner from "../components/GalleryBanner";
import RecruitmentForm from "./RecruitmentForm";
import PageHeader from "@/app/components/PageHeader";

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
      <PageHeader
        eyebrow={department}
        eyebrowTone="danger"
        title={`Recrutement ${department}`}
        description={`Candidature pour rejoindre le ${DEPARTMENT_NAMES[department]}. Les autres services sont actuellement à whitelist complète.`}
        className="mb-10"
      />

      <RecruitmentForm department={department} />
    </div>
  );
}
