import { redirect } from "next/navigation";
import { getSession, isStaff, isVerifiedMember } from "@/lib/auth";
import { fetchRosterMembers } from "@/lib/discord";
import MemberChat from "./MemberChat";

export default async function MessageriePage() {
  const session = await getSession();
  if (!session) redirect("/api/auth/discord/login");

  if (!isVerifiedMember(session)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
        <h1 className="font-display text-3xl font-semibold uppercase tracking-wide">Accès réservé</h1>
        <p className="mt-4 text-foreground-muted">
          La messagerie est réservée aux membres ayant passé leur WL sur le serveur CLK.
        </p>
      </div>
    );
  }

  const members = await fetchRosterMembers();

  return (
    <div className="mx-auto flex h-[calc(100vh-8rem)] max-w-6xl flex-col px-4 py-8 sm:px-6">
      <div className="mb-4">
        <span className="inline-flex items-center rounded-full border border-clk-primary/40 bg-clk-primary/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-clk-primary">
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
