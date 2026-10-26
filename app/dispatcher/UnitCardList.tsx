import type { LeoRosterMember } from "@/lib/discord";
import type { PatrolUnit, PatrolStatus } from "@/lib/patrolUnits";
import type { Assignment } from "@/lib/dispatchAssignments";
import UnitCard from "./UnitCard";
import type { LivePlayer } from "./DispatcherConsole";

export default function UnitCardList({
  units,
  livePlayers,
  assignments,
  leoRoster,
  selectedId,
  onSelect,
  onStatusChange,
  onNoteChange,
  onClearAssignment,
}: {
  units: PatrolUnit[];
  livePlayers: LivePlayer[];
  assignments: Assignment[];
  leoRoster: LeoRosterMember[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onStatusChange: (id: string, status: PatrolStatus) => void;
  onNoteChange: (id: string, note: string) => void;
  onClearAssignment: (id: string) => void;
}) {
  const assignmentByUnitId = new Map(assignments.map((a) => [a.unitId, a]));

  if (units.length === 0) {
    return (
      <p className="rounded-xl border border-border bg-background-elevated p-4 text-center text-sm text-foreground-muted">
        Aucune unité enregistrée — ajoutez-en depuis /patrouilles.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {units.map((unit) => (
        <UnitCard
          key={unit.id}
          unit={unit}
          matchedPlayers={livePlayers.filter((p) => p.unitId === unit.id)}
          assignment={assignmentByUnitId.get(unit.id)}
          leoRoster={leoRoster}
          selected={selectedId === unit.id}
          onSelect={() => onSelect(unit.id)}
          onStatusChange={(status) => onStatusChange(unit.id, status)}
          onNoteChange={(note) => onNoteChange(unit.id, note)}
          onClearAssignment={() => onClearAssignment(unit.id)}
        />
      ))}
    </div>
  );
}
