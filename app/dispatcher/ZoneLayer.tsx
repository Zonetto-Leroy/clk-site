import { ZONES, ZONE_GROUP_COLOR } from "@/lib/dispatchZones";

/** Panneaux de zones stylisés (statiques) — fond de carte /dispatcher, pas une image du jeu. */
export default function ZoneLayer() {
  return (
    <g>
      {ZONES.map((zone) => {
        const color = ZONE_GROUP_COLOR[zone.group];
        return (
          <g key={zone.name}>
            <rect
              x={zone.rect.x}
              y={zone.rect.y}
              width={zone.rect.width}
              height={zone.rect.height}
              rx={10}
              fill={color}
              fillOpacity={0.07}
              stroke={color}
              strokeOpacity={0.25}
              strokeWidth={1.5}
            />
            <text
              x={zone.rect.x + zone.rect.width / 2}
              y={zone.rect.y + zone.rect.height / 2}
              textAnchor="middle"
              dominantBaseline="middle"
              fill={color}
              fillOpacity={0.55}
              fontSize={13}
              fontWeight={600}
              style={{ textTransform: "uppercase", letterSpacing: "0.04em", pointerEvents: "none" }}
            >
              {zone.name}
            </text>
          </g>
        );
      })}
    </g>
  );
}
