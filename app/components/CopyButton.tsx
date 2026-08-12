"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";

export default function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // presse-papier indisponible (permissions navigateur) — ignoré silencieusement
    }
  };

  return (
    <button
      onClick={copy}
      className="shrink-0 rounded-lg p-2 text-foreground-muted transition-colors hover:bg-background-elevated hover:text-foreground"
      aria-label="Copier"
      title="Copier"
    >
      {copied ? <Check className="h-4 w-4 text-clk-success" /> : <Copy className="h-4 w-4" />}
    </button>
  );
}
