"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MAX_DESCRIPTION_LENGTH, MAX_TITLE_LENGTH } from "@/lib/propositions";

const FIELD_CLASS =
  "w-full rounded-lg border border-border bg-background-elevated px-3 py-2 text-sm outline-none focus:border-clk-danger/60";

export default function PropositionForm() {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setStatus("submitting");
    setError(null);

    const res = await fetch("/api/propositions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: data.get("title"), description: data.get("description") }),
    }).catch(() => null);

    if (res?.ok) {
      form.reset();
      setStatus("success");
      router.refresh();
    } else {
      const body = await res?.json().catch(() => null);
      setError(body?.error ?? "Une erreur est survenue lors de l'envoi. Réessaie plus tard.");
      setStatus("idle");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="title" className="mb-1.5 block text-sm font-medium">
          Titre
        </label>
        <input id="title" name="title" type="text" required maxLength={MAX_TITLE_LENGTH} className={FIELD_CLASS} />
      </div>

      <div>
        <label htmlFor="description" className="mb-1.5 block text-sm font-medium">
          Description de la proposition ou de la correction
        </label>
        <textarea
          id="description"
          name="description"
          required
          rows={5}
          maxLength={MAX_DESCRIPTION_LENGTH}
          className={FIELD_CLASS}
        />
      </div>

      <div role="status" aria-live="polite">
        {error && <p className="text-sm text-clk-danger">{error}</p>}
        {status === "success" && <p className="text-sm text-clk-success">Ta proposition a bien été envoyée.</p>}
      </div>

      <button
        type="submit"
        disabled={status === "submitting"}
        className="w-full rounded-full bg-clk-action px-6 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {status === "submitting" ? "Envoi…" : "Envoyer ma proposition"}
      </button>
    </form>
  );
}
