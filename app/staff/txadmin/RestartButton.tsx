"use client";

import { useState } from "react";

export default function RestartButton() {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  const restart = async () => {
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch("/api/staff/txadmin/restart", { method: "POST" });
      const data = await res.json();
      setResult(data);
    } catch {
      setResult({ ok: false, message: "Erreur réseau." });
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };

  if (confirming) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-sm text-foreground-muted">Couper tous les joueurs et redémarrer ?</span>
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
    );
  }

  return (
    <div>
      <button
        onClick={() => setConfirming(true)}
        className="rounded-full border border-clk-danger/50 px-4 py-1.5 text-sm font-semibold text-clk-danger transition-colors hover:bg-clk-danger/10"
      >
        Redémarrer le serveur
      </button>
      {result && (
        <p className={`mt-2 text-sm ${result.ok ? "text-clk-success" : "text-clk-danger"}`}>
          {result.message}
        </p>
      )}
    </div>
  );
}
