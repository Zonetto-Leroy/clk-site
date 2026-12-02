import type { Metadata } from "next";
import { fetchLeoRoster } from "@/lib/discord";
import { getAssignments } from "@/lib/dispatchAssignments";
import { getCalls } from "@/lib/dispatchCalls";
import { getMdtSession, isMdtSessionCurrent } from "@/lib/mdtAuth";
import { getPatrolUnits } from "@/lib/patrolUnits";
import MdtTerminal from "./MdtTerminal";
import TerminalLogin from "./TerminalLogin";

// Panneau dispatch de tRadio (serverAddress de tRadio/config/config.lua). Fichier serveur : l'adresse
// n'est jamais envoyée dans le code du navigateur, seulement aux opérateurs à accès complet.
const TRADIO_PANEL_URL = process.env.TRADIO_PANEL_URL || "http://217.145.72.102:25056/";

export const metadata: Metadata = {
  title: "Terminal MDT · California Law Keepers",
};

/**
 * Terminal MDT/CAD du dispatch (remplace l'ancien tableau public des patrouilles et la console
 * /dispatcher). Connexion par identifiant + mot de passe, créés sur Discord avec /dispatch-account.
 */
export default async function PatrolTerminalPage() {
  const session = await getMdtSession();
  // Compte révoqué ou mot de passe réinitialisé depuis la connexion : retour à l'écran de connexion.
  if (!session || !(await isMdtSessionCurrent(session))) {
    return <TerminalLogin expired={Boolean(session)} />;
  }

  const [units, assignments, calls, leoRoster] = await Promise.all([
    getPatrolUnits(),
    getAssignments(),
    getCalls(),
    fetchLeoRoster(),
  ]);

  return (
    <MdtTerminal
      operator={{
        discordId: session.discordId,
        matricule: session.matricule,
        displayName: session.displayName,
        rank: session.topRole?.name ?? null,
        access: session.access,
      }}
      initialUnits={units}
      initialAssignments={assignments}
      initialCalls={calls}
      leoRoster={leoRoster}
      tradioPanelUrl={session.access === "full" ? TRADIO_PANEL_URL : null}
    />
  );
}
