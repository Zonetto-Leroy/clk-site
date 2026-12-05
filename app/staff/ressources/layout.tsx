import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession, isStaff } from "@/lib/auth";
import AccessDenied from "@/app/components/AccessDenied";

// Listes internes : jamais indexées par les moteurs de recherche.
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

/** Catégorie « Ressources » : réservée au staff connecté, vérifié côté serveur pour toutes ses pages. */
export default async function RessourcesLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/api/auth/discord/login");
  if (!isStaff(session)) {
    return <AccessDenied>Cette section est réservée à l&apos;équipe CLK.</AccessDenied>;
  }
  return <>{children}</>;
}
