import { redirect } from "next/navigation";
import { getSession, isStaff } from "@/lib/auth";
import BotPanel from "./BotPanel";

export default async function StaffBotPage() {
  const session = await getSession();
  if (!session) redirect("/api/auth/discord/login");

  if (!isStaff(session)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
        <h1 className="font-display text-3xl font-semibold uppercase tracking-wide">Accès réservé</h1>
        <p className="mt-4 text-foreground-muted">Cette section est réservée à l&apos;équipe CLK.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="mb-10">
        <span className="inline-flex items-center rounded-full border border-clk-primary/40 bg-clk-primary/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-clk-primary">
          Équipe CLK
        </span>
        <h1 className="mt-4 font-display text-3xl font-semibold uppercase tracking-wide">Bot Discord (CLK Guardian)</h1>
        <p className="mt-2 text-foreground-muted">
          Redémarre le bot hébergé en production — utile s&apos;il plante ou ne répond plus.
        </p>
      </div>

      <BotPanel />
    </div>
  );
}
