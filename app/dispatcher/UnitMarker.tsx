import { worldToSvg } from "@/lib/mapProjection";
import { DISPATCH_STATUS_META, type DispatchStatusId } from "@/lib/dispatchStatus";
import type { LivePlayer } from "./DispatcherConsole";

export default function UnitMarker({
  player,
  status,
  selected,
  onSelect,
  onHover,
}: {
  player: LivePlayer;
  status?: DispatchStatusId;
  selected: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  const { x, y } = worldToSvg(player.x, player.y);
  const color = status ? DISPATCH_STATUS_META[status].color : "#5b6472"; // pas d'unité assignée = gris

  return (
    <g
      transform={`translate(${x},${y})`}
      className="transition-transform duration-[900ms] ease-linear motion-reduce:transition-none"
      style={{ cursor: "pointer" }}
      onClick={() => onSelect(player.unitId ?? player.discordId)}
      onMouseEnter={() => onHover(player.unitId ?? player.discordId)}
      onMouseLeave={() => onHover(null)}
    >
      {selected && <circle r={14} fill="none" stroke="#d7263d" strokeWidth={2} opacity={0.8} />}
      <circle
        r={8}
        fill={color}
        fillOpacity={player.stale ? 0.35 : 0.9}
        stroke={player.stale ? "#5b6472" : "#ffffff"}
        strokeDasharray={player.stale ? "3,2" : undefined}
        strokeWidth={1.5}
      />
      {player.callsign && (
        <text
          x={0}
          y={-14}
          textAnchor="middle"
          fontSize={11}
          fontWeight={700}
          fontFamily="var(--font-mono)"
          fill="#111827"
          opacity={player.stale ? 0.5 : 1}
          style={{ pointerEvents: "none", paintOrder: "stroke", stroke: "#fff", strokeWidth: 3 }}
        >
          {player.callsign}
        </text>
      )}
    </g>
  );
}
