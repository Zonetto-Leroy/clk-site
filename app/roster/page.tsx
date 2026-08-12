import { fetchRosterMembers } from "@/lib/discord";
import GalleryBanner from "../components/GalleryBanner";
import RosterList from "./RosterList";

export default async function RosterPage() {
  const members = await fetchRosterMembers();

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <GalleryBanner className="mb-8" />
      <div className="mb-8 text-center">
        <h1 className="font-display text-3xl font-semibold uppercase tracking-wide">Roster</h1>
        <p className="mt-2 text-foreground-muted">L&apos;annuaire des membres du serveur.</p>
      </div>

      {members.length > 0 ? (
        <RosterList members={members} />
      ) : (
        <p className="text-center text-sm text-foreground-muted">
          Impossible de récupérer l&apos;annuaire pour le moment.
        </p>
      )}
    </div>
  );
}
