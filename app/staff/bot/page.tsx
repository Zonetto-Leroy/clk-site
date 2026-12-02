import { redirect } from "next/navigation";
import { getSession, isStaff } from "@/lib/auth";
import BotPanel from "./BotPanel";
import AccessDenied from "@/app/components/AccessDenied";
import PageHeader from "@/app/components/PageHeader";

export default async function StaffBotPage() {
  const session = await getSession();
  if (!session) redirect("/api/auth/discord/login");

  if (!isStaff(session)) {
    return (
      <AccessDenied>
          Cette section est réservée à l&apos;équipe CLK.
        </AccessDenied>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <PageHeader
        align="left"
        eyebrow="Équipe CLK"
        eyebrowTone="accent"
        accent="county"
        title={<>Bot Discord (CLK Guardian)</>}
        description={<>Redémarre le bot hébergé en production — utile s&apos;il plante ou ne répond plus.</>}
        className="mb-10"
      />

      <BotPanel />
    </div>
  );
}
