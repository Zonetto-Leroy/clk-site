import { getSession, isStaff } from "@/lib/auth";
import { fetchLeoRoster } from "@/lib/discord";
import { getPatrolUnits } from "@/lib/patrolUnits";
import PatrolBoard from "./PatrolBoard";

export default async function PatrolPage() {
  const [session, units, leoRoster] = await Promise.all([getSession(), getPatrolUnits(), fetchLeoRoster()]);

  const leoRoleId = process.env.LEO_ROLE_ID;
  const probationaryLeoRoleId = process.env.PROBATIONARY_LEO_ROLE_ID;
  const hasLeoRole = Boolean(
    session && session.roles.some((r) => r.id === leoRoleId || r.id === probationaryLeoRoleId)
  );
  const canEdit = hasLeoRole || isStaff(session);

  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <div className="mb-10 text-center">
        <h1 className="font-display text-3xl font-semibold uppercase tracking-wide">Unités de patrouille</h1>
        <p className="mx-auto mt-3 max-w-xl text-foreground-muted">
          Suivi en direct des unités LAPD, Dispatch et CHP en service sur le serveur.
        </p>
      </div>

      <PatrolBoard initialUnits={units} canEdit={canEdit} leoRoster={leoRoster} />
    </div>
  );
}
