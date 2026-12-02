import { fetchRosterMembers } from "@/lib/discord";
import GalleryBanner from "../components/GalleryBanner";
import RosterList from "./RosterList";
import PageHeader from "@/app/components/PageHeader";

export default async function RosterPage() {
  const members = await fetchRosterMembers();

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <GalleryBanner className="mb-8" />
      <PageHeader eyebrow="Communauté" title="Roster" description="L'annuaire des membres du serveur." className="mb-10" />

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
