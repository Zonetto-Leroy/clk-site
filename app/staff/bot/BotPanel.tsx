"use client";

import { useEffect, useState, useCallback } from "react";

type BotStatus = { online: boolean; label?: string; uptime?: number; restarts?: number };

function formatUptime(ms?: number): string {
  if (!ms) return "—";
  const sec = Math.floor((Date.now() - ms) / 1000);
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h`;
  return `${Math.floor(h / 24)} j`;
}

export default function BotPanel() {
  const [status, setStatus] = useState<BotStatus | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/staff/bot-guardian/status", { cache: "no-store" });
      setStatus(await res.json());
    } catch {
      setStatus({ online: false, label: "erreur réseau" });
    }
  }, []);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 10000);
    return () => clearInterval(interval);
  }, [refresh]);

  const restart = async () => {
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch("/api/staff/bot-guardian/restart", { method: "POST" });
      const data = await res.json();
      setResult(data);
    } catch {
      setResult({ ok: false, message: "Erreur réseau." });
    } finally {
      setBusy(false);
      setConfirming(false);
      refresh();
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-background-elevated p-6">
      <div className="flex items-center gap-3">
        <span className={`h-3 w-3 rounded-full ${status?.online ? "bg-clk-success" : "bg-clk-danger"}`} />
        <span className="font-display text-lg font-semibold uppercase tracking-wide">
          {status ? (status.online ? "En ligne" : status.label || "Hors ligne") : "Chargement…"}
        </span>
      </div>

      {status?.online && (
        <p className="mt-2 text-sm text-foreground-muted">
          Actif depuis {formatUptime(status.uptime)} — {status.restarts ?? 0} redémarrage(s) au total
        </p>
      )}

      <div className="mt-5">
        {confirming ? (
          <div className="flex items-center gap-2">
            <span className="text-sm text-foreground-muted">Redémarrer le bot Discord ?</span>
            <button
              onClick={restart}
              disabled={busy}
              className="rounded-full bg-clk-danger px-4 py-1.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {busy ? "Redémarrage…" : "Confirmer"}
            </button>
            <button
              onClick={() => setConfirming(false)}
              disabled={busy}
              className="rounded-full border border-border px-4 py-1.5 text-sm font-medium text-foreground-muted hover:text-foreground"
            >
              Annuler
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirming(true)}
            className="rounded-full bg-clk-danger px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            Redémarrer le bot
          </button>
        )}
        {result && (
          <p className={`mt-2 text-sm ${result.ok ? "text-clk-success" : "text-clk-danger"}`}>{result.message}</p>
        )}
      </div>
    </div>
  );
}
