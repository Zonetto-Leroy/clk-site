import { redirect } from "next/navigation";
import { getSession, isStaff, isVerifiedMember } from "@/lib/auth";
import { fetchRosterMembers } from "@/lib/discord";
import MemberChat from "./MemberChat";
import AccessDenied from "@/app/components/AccessDenied";

export default async function MessageriePage() {
  const session = await getSession();
  if (!session) redirect("/api/auth/discord/login");

  if (!isVerifiedMember(session)) {
    return (
      <AccessDenied>
          La messagerie est réservée aux membres ayant passé leur WL sur le serveur CLK.
        </AccessDenied>
    );
  }

  const members = await fetchRosterMembers();

  return (
    <div className="mx-auto flex h-[calc(100vh-8rem)] max-w-6xl flex-col px-4 py-8 sm:px-6">
      <div className="mb-4">
        <span className="inline-flex items-center rounded-full border border-clk-accent/40 bg-clk-accent/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-clk-accent">
          Espace membres
        </span>
        <h1 className="mt-3 font-display text-2xl font-semibold uppercase tracking-wide">Messagerie</h1>
      </div>
      <MemberChat
        members={members.map((m) => ({ id: m.id, displayName: m.displayName, avatarUrl: m.avatarUrl }))}
        canManageChannels={isStaff(session)}
      />
    </div>
  );
}
