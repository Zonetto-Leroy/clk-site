import { redirect } from "next/navigation";
import { getSession, isStaff } from "@/lib/auth";
import { fetchStaffMembers } from "@/lib/discord";
import StaffChat from "./StaffChat";
import AccessDenied from "@/app/components/AccessDenied";
import PageHeader from "@/app/components/PageHeader";

export default async function StaffMessageriePage() {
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
    <div className="mx-auto flex h-[calc(100vh-8rem)] max-w-6xl flex-col px-4 py-8 sm:px-6">
      <PageHeader
        align="left"
        eyebrow="Équipe CLK"
        eyebrowTone="accent"
        accent="none"
        title={<>Messagerie</>}
        className="mb-4"
      />
      <StaffChat staffMembers={staffMembers} />
    </div>
  );
}
