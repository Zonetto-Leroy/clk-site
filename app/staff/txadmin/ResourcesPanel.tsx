"use client";

import { useState } from "react";
import { ListTree, Play, RotateCw, Square } from "lucide-react";
import type { TxAdminResourceGroup, ResourceAction } from "@/lib/txadmin";

export default function ResourcesPanel() {
  const [shown, setShown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [groups, setGroups] = useState<TxAdminResourceGroup[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, string>>({});

  const loadResources = async () => {
    setShown(true);
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/staff/txadmin/resources");
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Liste des ressources indisponible.");
        return;
      }
      setGroups(data.groups);
    } catch {
      setError("Erreur réseau.");
    } finally {
      setLoading(false);
    }
  };

  const runAction = async (action: ResourceAction, resource: string) => {
    const key = `${action}:${resource}`;
    setPendingKey(key);
    setFeedback((prev) => ({ ...prev, [resource]: "" }));
    try {
      const res = await fetch("/api/staff/txadmin/resources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, resource }),
      });
      const data = await res.json();
      setFeedback((prev) => ({ ...prev, [resource]: data.message }));
    } catch {
      setFeedback((prev) => ({ ...prev, [resource]: "Erreur réseau." }));
    } finally {
      setPendingKey(null);
    }
  };

  if (!shown) {
    return (
      <button
        onClick={loadResources}
        className="flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium text-foreground-muted transition-colors hover:border-clk-danger/60 hover:text-foreground"
      >
        <ListTree className="h-4 w-4" /> Montrer la liste des ressources
      </button>
    );
  }

  if (loading) {
    return <p className="text-sm text-foreground-muted">Chargement…</p>;
  }

  if (error || !groups) {
    return <p className="text-sm text-foreground-muted">{error || "Liste indisponible."}</p>;
  }

  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <div key={group.subPath}>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground-muted">
            {group.subPath}
          </h3>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {group.resources.map((res) => (
              <div
                key={res.name}
                className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background-elevated px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium">{res.name}</span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold uppercase ${
                        res.status === "started"
                          ? "bg-clk-success/10 text-clk-success"
                          : "bg-clk-danger/10 text-clk-danger"
                      }`}
                    >
                      {res.status}
                    </span>
                  </div>
                  {(res.author || res.version) && (
                    <div className="truncate text-xs text-foreground-muted">
                      {res.author} {res.version}
                    </div>
                  )}
                  {feedback[res.name] && (
                    <div className="mt-1 truncate text-xs text-foreground-muted">{feedback[res.name]}</div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    onClick={() => runAction("start_res", res.name)}
                    disabled={pendingKey !== null}
                    className="rounded-lg p-1.5 text-clk-success hover:bg-clk-success/10 disabled:opacity-40"
                    aria-label={`Démarrer ${res.name}`}
                    title="Démarrer"
                  >
                    <Play className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => runAction("restart_res", res.name)}
                    disabled={pendingKey !== null}
                    className="rounded-lg p-1.5 text-clk-primary hover:bg-clk-primary/10 disabled:opacity-40"
                    aria-label={`Redémarrer ${res.name}`}
                    title="Redémarrer"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => runAction("stop_res", res.name)}
                    disabled={pendingKey !== null}
                    className="rounded-lg p-1.5 text-clk-danger hover:bg-clk-danger/10 disabled:opacity-40"
                    aria-label={`Arrêter ${res.name}`}
                    title="Arrêter"
                  >
                    <Square className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
