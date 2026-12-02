import { redirect } from "next/navigation";
import { getSession, isStaff } from "@/lib/auth";
import { fetchStaffMembers } from "@/lib/discord";
import AbsencesManager from "./AbsencesManager";
import AccessDenied from "@/app/components/AccessDenied";
import PageHeader from "@/app/components/PageHeader";

export default async function StaffAbsencesPage() {
  const session = await getSession();
  if (!session) redirect("/api/auth/discord/login");

  if (!isStaff(session)) {
    return (
      <AccessDenied>
          Cette section est réservée à l&apos;équipe CLK.
        </AccessDenied>
    );
  }

  const staffMembers = await fetchStaffMembers();

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <PageHeader
        align="left"
        eyebrow="Équipe CLK"
        eyebrowTone="accent"
        accent="county"
        title={<>Absences</>}
        description={<>Déclare tes indisponibilités et vois celles du reste de l&apos;équipe.</>}
        className="mb-10"
      />

      <AbsencesManager staffMembers={staffMembers} />
    </div>
  );
}
