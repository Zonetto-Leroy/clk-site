"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

export default function DeleteSessionButton({
  sessionId,
  title,
  className,
}: {
  sessionId: string;
  title: string;
  className?: string;
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  const remove = async () => {
    if (!window.confirm(`Supprimer la session "${title}" ? Elle sera retirée de Discord et du site.`)) {
      return;
    }
    setDeleting(true);
    try {
      const res = await fetch(`/api/staff/sessions/${sessionId}`, { method: "DELETE" });
      if (res.ok) {
        router.refresh();
      } else {
        const data = await res.json().catch(() => null);
        window.alert(data?.error || "Impossible de supprimer la session.");
        setDeleting(false);
      }
    } catch {
      window.alert("Erreur réseau.");
      setDeleting(false);
    }
  };

  return (
    <button
      onClick={remove}
      disabled={deleting}
      aria-label={`Supprimer la session ${title}`}
      title="Supprimer la session"
      className={
        className ??
        "flex shrink-0 items-center gap-1.5 rounded-lg p-1.5 text-foreground-muted transition-colors duration-150 hover:bg-clk-danger/10 hover:text-clk-danger disabled:opacity-50"
      }
    >
      <Trash2 className="h-4 w-4" />
    </button>
  );
}
