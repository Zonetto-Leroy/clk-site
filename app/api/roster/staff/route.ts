import { NextResponse } from "next/server";
import { fetchGuildRoles, fetchStaffMembers, computeTopRole, roleColorToHex } from "@/lib/discord";

export const revalidate = 300;

// Roles personnels/vanity a ignorer pour le regroupement : un membre qui possede l'un
// de ces roles en plus de son grade normal doit apparaitre sous son grade, pas sous
// une categorie a part portant le nom de son role personnel.
const PERSONAL_ROLE_NAMES = ["drixize"];

/**
 * Endpoint public (sans authentification) : hierarchie de l'equipe CLK, groupee par
 * grade comme sur /roster, mais filtree aux membres possedant STAFF_ROLE_ID.
 * Consomme par l'ecran de chargement FiveM (qui ne peut pas embarquer le token du bot).
 */
export async function GET() {
  const [staffMembers, guildRoles] = await Promise.all([fetchStaffMembers(), fetchGuildRoles()]);
  const groupingRoles = guildRoles.filter((r) => !PERSONAL_ROLE_NAMES.includes(r.name.toLowerCase()));

  const staff = staffMembers
    .map((m) => ({
      displayName: m.displayName,
      topRole: computeTopRole(m.roleIds, groupingRoles),
    }))
    .sort((a, b) => (b.topRole?.position ?? -1) - (a.topRole?.position ?? -1));

  const groupsMap = new Map<string, { name: string; color: string; members: string[] }>();
  for (const member of staff) {
    const key = member.topRole?.id ?? "none";
    if (!groupsMap.has(key)) {
      groupsMap.set(key, {
        name: member.topRole?.name ?? "Équipe CLK",
        color: member.topRole ? roleColorToHex(member.topRole.color) : "#99a1af",
        members: [],
      });
    }
    groupsMap.get(key)!.members.push(member.displayName);
  }

  return NextResponse.json({ groups: Array.from(groupsMap.values()) }, { headers: corsHeaders() });
}

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "public, max-age=300",
  };
}
