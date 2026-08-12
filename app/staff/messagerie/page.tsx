import { redirect } from "next/navigation";
import { getSession, isStaff } from "@/lib/auth";
import { fetchStaffMembers } from "@/lib/discord";
import StaffChat from "./StaffChat";

export default async function StaffMessageriePage() {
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
    <div className="mx-auto flex h-[calc(100vh-8rem)] max-w-6xl flex-col px-4 py-8 sm:px-6">
      <div className="mb-4">
        <span className="inline-flex items-center rounded-full border border-clk-primary/40 bg-clk-primary/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-clk-primary">
          Équipe CLK
        </span>
        <h1 className="mt-3 font-display text-2xl font-semibold uppercase tracking-wide">Messagerie</h1>
      </div>
      <StaffChat staffMembers={staffMembers} />
    </div>
  );
}
