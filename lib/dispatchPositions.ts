import { getRedis } from "./redis";

const KEY = "dispatch:positions";

export type LivePlayerPosition = {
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
};

export type PositionsSnapshot = {
  generatedAt: string; // ISO, défini par clk-dispatch à chaque poussée
  players: LivePlayerPosition[];
};

/**
 * Lit le dernier instantané de positions poussé par la ressource FiveM clk-dispatch.
 * Ce module ne SCRIT jamais dans Redis : la ressource écrit directement via l'API REST
 * Upstash (voir California Law Keepers\[clk-core]\clk-dispatch\server\main.lua).
 */
export async function getPositionsSnapshot(): Promise<PositionsSnapshot | null> {
  const redis = getRedis();
  if (!redis) return null;
  const raw = await redis.get<string | PositionsSnapshot>(KEY);
  if (!raw) return null;
  try {
    return typeof raw === "string" ? (JSON.parse(raw) as PositionsSnapshot) : raw;
  } catch {
    return null;
  }
}
