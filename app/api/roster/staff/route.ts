import { NextResponse } from "next/server";
import { fetchGuildRoles, fetchPublicStaffMembers, computeTopRole, roleColorToHex } from "@/lib/discord";

export const revalidate = 300;

// Roles personnels/vanity a ignorer pour le regroupement : un membre qui possede l'un
// de ces roles en plus de son grade normal doit apparaitre sous son grade, pas sous
// une categorie a part portant le nom de son role personnel.
const PERSONAL_ROLE_NAMES = ["drixize"];

/**
 * Endpoint public (sans authentification) : hierarchie de l'equipe CLK, groupee par
 * grade comme sur /roster, mais filtree aux membres possedant STAFF_ROLE_ID ou le role STAFF CLK.
 * Consomme par l'ecran de chargement FiveM (qui ne peut pas embarquer le token du bot).
 */
export async function GET() {
  const [staffMembers, guildRoles] = await Promise.all([fetchPublicStaffMembers(), fetchGuildRoles()]);
  const groupingRoles = guildRoles.filter((r) => !PERSONAL_ROLE_NAMES.includes(r.name.toLowerCase()));

  const staff = staffMembers
    .map((m) => ({
      displayName: m.displayName,
      avatarUrl: m.avatarUrl,
      topRole: computeTopRole(m.roleIds, groupingRoles),
    }))
    .sort((a, b) => (b.topRole?.position ?? -1) - (a.topRole?.position ?? -1));

  // members : noms seuls (anciens ecrans de chargement) ; profiles : nom + photo Discord (carrousel)
  const groupsMap = new Map<
    string,
    { name: string; color: string; members: string[]; profiles: { name: string; avatar: string | null }[] }
  >();
  for (const member of staff) {
    const key = member.topRole?.id ?? "none";
    if (!groupsMap.has(key)) {
      groupsMap.set(key, {
        name: member.topRole?.name ?? "Équipe CLK",
        color: member.topRole ? roleColorToHex(member.topRole.color) : "#99a1af",
        members: [],
        profiles: [],
      });
    }
    const group = groupsMap.get(key)!;
    group.members.push(member.displayName);
    group.profiles.push({ name: member.displayName, avatar: largeAvatar(member.avatarUrl) });
  }

  return NextResponse.json({ groups: Array.from(groupsMap.values()) }, { headers: corsHeaders() });
}

// Photo affichee en grand sur l'ecran de chargement : 256 px au lieu des 64 px du site
function largeAvatar(url: string | null): string | null {
  return url ? url.replace(/([?&])size=\d+/, "$1size=256") : null;
}

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "public, max-age=300",
  };
}
