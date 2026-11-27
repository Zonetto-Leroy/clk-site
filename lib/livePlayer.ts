/**
 * Position en direct d'un joueur sur le terminal MDT (flux clk-dispatch via /api/dispatcher/positions),
 * enrichie de son unité et de l'état de fraîcheur calculé côté navigateur.
 */
export type LivePlayer = {
  discordId: string;
  job: string;
  grade?: string;
  x: number;
  y: number;
  z: number;
  heading: number;
  inVehicle: boolean;
  vehiclePlate: string | null;
  vehicleModel: number | string | null;
  unitId: string | null;
  callsign: string | null;
  department: string | null;
  postal: string | null;
  lastSeenAt: number;
  stale: boolean;
};

/** Ce que renvoie l'API (sans les champs de fraîcheur calculés par le navigateur). */
export type ApiLivePlayer = Omit<LivePlayer, "lastSeenAt" | "stale">;
