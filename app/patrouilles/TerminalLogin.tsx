"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import MdtShell from "./MdtShell";

const BOOT_LINES = [
  "CLK-CAD v2.0 · Los Angeles Regional Communications Center",
  "Connexion au réseau sécurisé LA-RCC ........ OK",
  "Liaison AVL (positions des unités) ......... OK",
  "File des appels 911 ........................ OK",
  "Authentification de l'opérateur requise.",
];

export default function TerminalLogin({ expired = false }: { expired?: boolean }) {
  const router = useRouter();
  const [shown, setShown] = useState(0);
  const [matricule, setMatricule] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(expired ? "Session terminée ou mot de passe changé. Reconnecte-toi." : null);
  const [loading, setLoading] = useState(false);

  // Lignes de démarrage affichées une à une, façon terminal.
  useEffect(() => {
    if (shown >= BOOT_LINES.length) return;
    const t = setTimeout(() => setShown((n) => n + 1), 220);
    return () => clearTimeout(t);
  }, [shown]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!matricule.trim() || !password) {
      setError("Identifiant et mot de passe requis.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/mdt/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matricule, password }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error || "Connexion impossible.");
        setPassword("");
        return;
      }
      router.refresh();
    } catch {
      setError("Réseau indisponible. Réessaie.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <MdtShell>
      <div className="flex flex-1 items-center justify-center overflow-y-auto px-4 py-10">
        <div className="w-full max-w-lg overflow-hidden rounded-lg border border-border bg-background-elevated shadow-2xl shadow-black/50">
          <div className="flex items-center justify-between border-b border-border bg-background px-4 py-2 font-mono text-[0.7rem] uppercase tracking-widest text-foreground-muted">
            <span className="flex items-center gap-2">
              <Lock className="h-3 w-3 text-clk-gold" /> Terminal d&apos;accès sécurisé
            </span>
            <span>LA-RCC</span>
          </div>

          <div className="px-6 pb-6 pt-5">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="" className="h-12 w-12" />
              <div>
                <p className="font-display text-xl font-semibold uppercase tracking-wide">CLK · CAD / MDT</p>
                <p className="text-xs uppercase tracking-widest text-foreground-muted">California Law Keepers · Dispatch</p>
              </div>
            </div>

            <div className="mt-5 min-h-[7.5rem] rounded border border-border bg-background px-3 py-2.5 font-mono text-[0.72rem] leading-relaxed">
              {BOOT_LINES.slice(0, shown).map((line, i) => (
                <p key={line} className={i === BOOT_LINES.length - 1 ? "text-clk-gold" : "text-[#3fcf8e]"}>
                  &gt; {line}
                </p>
              ))}
              {shown < BOOT_LINES.length && <span className="inline-block h-3 w-1.5 animate-pulse bg-[#3fcf8e]" />}
            </div>

            <form onSubmit={submit} className="mt-5 flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-mono text-[0.68rem] uppercase tracking-widest text-foreground-muted">Identifiant</span>
                <input
                  value={matricule}
                  onChange={(e) => setMatricule(e.target.value.toUpperCase())}
                  placeholder="D-0000"
                  autoComplete="username"
                  autoFocus
                  maxLength={10}
                  className="rounded border border-border bg-background px-3 py-2 font-mono text-sm uppercase tracking-wider outline-none placeholder:text-foreground-muted/50 focus:border-clk-gold/60"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-mono text-[0.68rem] uppercase tracking-widest text-foreground-muted">Mot de passe</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  maxLength={64}
                  className="rounded border border-border bg-background px-3 py-2 font-mono text-sm outline-none focus:border-clk-gold/60"
                />
              </label>

              {error && (
                <p role="alert" className="rounded border border-clk-danger/40 bg-clk-danger/10 px-3 py-2 font-mono text-xs text-[#ff6b78]">
                  &gt;&gt; ACCÈS REFUSÉ · {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="mt-1 rounded bg-clk-gold px-4 py-2.5 font-mono text-sm font-semibold uppercase tracking-widest text-[#070d1a] hover:brightness-110 disabled:opacity-60"
              >
                {loading ? "Vérification…" : "Ouvrir la session"}
              </button>
            </form>

            <p className="mt-5 border-t border-border pt-4 text-xs leading-relaxed text-foreground-muted">
              Pas d&apos;identifiants ? Sur le Discord CLK, tape <span className="font-mono text-foreground">/dispatch-account creer</span>.
              Réservé au dispatch, au staff et aux agents (LEO, AMR).
            </p>
          </div>
        </div>
      </div>
    </MdtShell>
  );
}
