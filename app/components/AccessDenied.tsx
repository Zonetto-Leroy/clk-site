import type { ReactNode } from "react";
import PageHeader from "./PageHeader";

/** Page « Accès réservé » commune (staff, messagerie…). */
export default function AccessDenied({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
      <PageHeader eyebrow="Accès réservé" eyebrowTone="danger" title="Zone protégée" description={children} className="" />
    </div>
  );
}
