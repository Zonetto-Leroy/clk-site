import { redirect } from "next/navigation";
import { getSession, isStaff } from "@/lib/auth";
import { fetchStaffMembers } from "@/lib/discord";
import AbsencesManager from "./AbsencesManager";

export default async function StaffAbsencesPage() {
  const session = await getSession();
  if (!session) redirect("/api/auth/discord/login");

  if (!isStaff(session)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
        <h1 className="font-display text-3xl font-semibold uppercase tracking-wide">Accès réservé</h1>
        <p className="mt-4 text-foreground-muted">
          Cette section est réservée à l&apos;équipe CLK.
        </p>
      </div>
    );
  }

  const staffMembers = await fetchStaffMembers();

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="mb-10">
        <span className="inline-flex items-center rounded-full border border-clk-primary/40 bg-clk-primary/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-clk-primary">
          Équipe CLK
        </span>
        <h1 className="mt-4 font-display text-3xl font-semibold uppercase tracking-wide">Absences</h1>
        <p className="mt-2 text-foreground-muted">
          Déclare tes indisponibilités et vois celles du reste de l&apos;équipe.
        </p>
      </div>

      <AbsencesManager staffMembers={staffMembers} />
    </div>
  );
}
