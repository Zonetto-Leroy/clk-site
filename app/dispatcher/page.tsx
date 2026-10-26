import { redirect } from "next/navigation";
import { getSession, isStaff, isDispatcher } from "@/lib/auth";
import { getPatrolUnits } from "@/lib/patrolUnits";
import { getAssignments } from "@/lib/dispatchAssignments";
import { getCalls } from "@/lib/dispatchCalls";
import { fetchLeoRoster } from "@/lib/discord";
import DispatcherConsole from "./DispatcherConsole";

export default async function DispatcherPage() {
  const session = await getSession();
  if (!session) redirect("/api/auth/discord/login");

  if (!(isDispatcher(session) || isStaff(session))) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
        <h1 className="font-display text-3xl font-semibold uppercase tracking-wide">Accès réservé</h1>
        <p className="mt-4 text-foreground-muted">Cette section est réservée aux dispatchers CLK.</p>
      </div>
    );
  }

  const [units, assignments, calls, leoRoster] = await Promise.all([
    getPatrolUnits(),
    getAssignments(),
    getCalls(),
    fetchLeoRoster(),
  ]);

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 sm:px-6">
      <div className="mb-6">
        <span className="inline-flex items-center rounded-full border border-clk-gold/40 bg-clk-gold/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-clk-gold">
          Dispatch
        </span>
        <h1 className="mt-4 font-display text-3xl font-semibold uppercase tracking-wide">Console dispatcher</h1>
        <p className="mt-2 max-w-2xl text-foreground-muted">
          Positions en direct des unités LAPD, LASD, CHP, AMR et Dispatch en service.
        </p>
      </div>

      <DispatcherConsole initialUnits={units} initialAssignments={assignments} initialCalls={calls} leoRoster={leoRoster} />
    </div>
  );
}
