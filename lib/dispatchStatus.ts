/**
 * Registre centralisé des statuts d'unité, partagé par /patrouilles et /dispatcher.
 * Remplace l'ancien PATROL_STATUS_META (service/busy/offline uniquement) par une liste
 * extensible incluant Code 4 / Code 6. Record<DispatchStatusId, ...> (pas Partial) : oublier
 * une entrée casse tsc au lieu de rendre un statut sans libellé/couleur en silence.
 */

export type DispatchStatusId = "service" | "code4" | "code6" | "busy" | "offline";

export const DISPATCH_STATUS_IDS: DispatchStatusId[] = ["service", "code4", "code6", "busy", "offline"];

export type DispatchStatusMeta = { label: string; color: string; available: boolean };

export const DISPATCH_STATUS_META: Record<DispatchStatusId, DispatchStatusMeta> = {
  service: { label: "En service", color: "#1f8a70", available: true },
  code4: { label: "Code 4 — Sous contrôle", color: "#1f8a70", available: true },
  code6: { label: "Code 6 — Sur intervention", color: "#b8902f", available: false },
  busy: { label: "CODE 7 — Pause", color: "#b5790f", available: false },
  offline: { label: "Hors service", color: "#5b6472", available: false },
};

export function isDispatchStatusId(value: string): value is DispatchStatusId {
  return (DISPATCH_STATUS_IDS as string[]).includes(value);
}
