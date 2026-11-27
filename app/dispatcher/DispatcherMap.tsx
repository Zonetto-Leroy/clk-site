"use client";

import { useRef, useState } from "react";
import { MAP_VIEWBOX } from "@/lib/mapProjection";
import type { PatrolUnit } from "@/lib/patrolUnits";
import ZoneLayer from "./ZoneLayer";
import UnitMarker from "./UnitMarker";
import type { LivePlayer } from "@/lib/livePlayer";

const MIN_SCALE = 1;
const MAX_SCALE = 6;

export default function DispatcherMap({
  units,
  livePlayers,
  selectedId,
  onSelect,
  feedDown,
  heightClass = "h-[70vh]",
}: {
  units: PatrolUnit[];
  livePlayers: LivePlayer[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  feedDown: boolean;
  /** Hauteur de la carte (classe Tailwind), pour l'insérer dans un panneau du terminal. */
  heightClass?: string;
}) {
  const [view, setView] = useState({ scale: 1, tx: 0, ty: 0 });
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; startTx: number; startTy: number } | null>(null);
  const statusByUnitId = new Map(units.map((u) => [u.id, u.status]));

  function onWheel(e: React.WheelEvent<SVGSVGElement>) {
    e.preventDefault();
    setView((v) => {
      const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, v.scale - e.deltaY * 0.0015 * v.scale));
      return { ...v, scale: next };
    });
  }

  function onMouseDown(e: React.MouseEvent<SVGSVGElement>) {
    dragRef.current = { startX: e.clientX, startY: e.clientY, startTx: view.tx, startTy: view.ty };
  }

  function onMouseMove(e: React.MouseEvent<SVGSVGElement>) {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setView((v) => ({ ...v, tx: dragRef.current!.startTx + dx, ty: dragRef.current!.startTy + dy }));
  }

  function endDrag() {
    dragRef.current = null;
  }

  function resetView() {
    setView({ scale: 1, tx: 0, ty: 0 });
  }

  const hoveredPlayer = livePlayers.find((p) => (p.unitId ?? p.discordId) === hoveredId);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-background-elevated">
      <div className="absolute left-3 top-3 z-10 flex items-center gap-2">
        <span className="rounded-full border border-border bg-background/90 px-3 py-1 text-xs font-medium text-foreground-muted backdrop-blur">
          {livePlayers.length} unité{livePlayers.length > 1 ? "s" : ""} suivie{livePlayers.length > 1 ? "s" : ""}
        </span>
        {feedDown && (
          <span className="rounded-full border border-clk-danger/40 bg-clk-danger/10 px-3 py-1 text-xs font-medium text-clk-danger">
            Flux interrompu
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={resetView}
        className="absolute right-3 top-3 z-10 rounded-full border border-border bg-background/90 px-3 py-1 text-xs font-medium text-foreground-muted backdrop-blur hover:text-foreground"
      >
        Recentrer
      </button>

      {hoveredPlayer?.callsign && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-lg border border-border bg-background/95 px-3 py-1.5 text-xs font-mono backdrop-blur">
          {hoveredPlayer.callsign}
        </div>
      )}

      <svg
        viewBox={`0 0 ${MAP_VIEWBOX.width} ${MAP_VIEWBOX.height}`}
        className={`${heightClass} w-full ${feedDown ? "grayscale" : ""}`}
        onWheel={onWheel}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={endDrag}
        onMouseLeave={endDrag}
        style={{ touchAction: "none" }}
      >
        <g transform={`translate(${view.tx},${view.ty}) scale(${view.scale})`}>
          <rect x={0} y={0} width={MAP_VIEWBOX.width} height={MAP_VIEWBOX.height} fill="var(--background)" />
          <ZoneLayer />
          {livePlayers.map((p) => (
            <UnitMarker
              key={p.discordId}
              player={p}
              status={p.unitId ? statusByUnitId.get(p.unitId) : undefined}
              selected={(p.unitId ?? p.discordId) === selectedId}
              onSelect={onSelect}
              onHover={setHoveredId}
            />
          ))}
        </g>
      </svg>
    </div>
  );
}
