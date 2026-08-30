"use client";

import { useState, type FormEvent } from "react";

type Status = "idle" | "submitting" | "success" | "error" | "age_too_low";

export default function CandidatureClkForm() {
  const [status, setStatus] = useState<Status>("idle");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const form = e.currentTarget;
    const data = new FormData(form);
    const ageIRL = data.get("ageIRL");

    if (Number(ageIRL) < 16) {
      setStatus("age_too_low");
      return;
    }

    setStatus("submitting");

    const res = await fetch("/api/candidature-clk/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        firstName: data.get("firstName"),
        ageIRL: data.get("ageIRL"),
        characterName: data.get("characterName"),
        motivation: data.get("motivation"),
        goal: data.get("goal"),
        howFound: data.get("howFound"),
      }),
    });

    if (res.ok) {
      setStatus("success");
      form.reset();
    } else {
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div className="rounded-xl border border-clk-success/40 bg-clk-success/10 p-6 text-center text-sm text-clk-success">
        Ta candidature a bien été envoyée à l&apos;équipe CLK. Tu seras recontacté sur Discord.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="firstName" className="mb-1.5 block text-sm font-medium">
          Prénom <span className="font-normal text-foreground-muted">(optionnel — IRL)</span>
        </label>
        <input
          id="firstName"
          name="firstName"
          type="text"
          maxLength={100}
          className="w-full rounded-lg border border-border bg-background-elevated px-3 py-2 text-sm outline-none focus:border-clk-danger/60"
        />
      </div>

      <div>
        <label htmlFor="ageIRL" className="mb-1.5 block text-sm font-medium">
          Âge IRL
        </label>
        <input
          id="ageIRL"
          name="ageIRL"
          type="number"
          min={16}
          required
          placeholder="L'âge minimal est 16 ans"
          className="w-full rounded-lg border border-border bg-background-elevated px-3 py-2 text-sm outline-none focus:border-clk-danger/60"
        />
      </div>

      <div>
        <label htmlFor="characterName" className="mb-1.5 block text-sm font-medium">
          Nom du personnage
        </label>
        <input
          id="characterName"
          name="characterName"
          type="text"
          required
          maxLength={100}
          className="w-full rounded-lg border border-border bg-background-elevated px-3 py-2 text-sm outline-none focus:border-clk-danger/60"
        />
      </div>

      <div>
        <label htmlFor="motivation" className="mb-1.5 block text-sm font-medium">
          Motivation
        </label>
        <textarea
          id="motivation"
          name="motivation"
          required
          rows={4}
          maxLength={1000}
          placeholder="Pourquoi veux-tu rejoindre California Law Keepers ?"
          className="w-full rounded-lg border border-border bg-background-elevated px-3 py-2 text-sm outline-none focus:border-clk-danger/60"
        />
      </div>

      <div>
        <label htmlFor="goal" className="mb-1.5 block text-sm font-medium">
          Objectif <span className="font-normal text-foreground-muted">(quel service à terme)</span>
        </label>
        <input
          id="goal"
          name="goal"
          type="text"
          required
          maxLength={200}
          placeholder="Ex : LAPD, LASD, CHP, LAFD…"
          className="w-full rounded-lg border border-border bg-background-elevated px-3 py-2 text-sm outline-none focus:border-clk-danger/60"
        />
      </div>

      <div>
        <label htmlFor="howFound" className="mb-1.5 block text-sm font-medium">
          Comment avez-vous connu le serveur
        </label>
        <input
          id="howFound"
          name="howFound"
          type="text"
          required
          maxLength={200}
          className="w-full rounded-lg border border-border bg-background-elevated px-3 py-2 text-sm outline-none focus:border-clk-danger/60"
        />
      </div>

      {status === "age_too_low" && (
        <p className="text-sm text-clk-danger">L&apos;âge minimal pour candidater est 16 ans.</p>
      )}

      {status === "error" && (
        <p className="text-sm text-clk-danger">Une erreur est survenue lors de l&apos;envoi. Réessaie plus tard.</p>
      )}

      <button
        type="submit"
        disabled={status === "submitting"}
        className="w-full rounded-full bg-clk-danger px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {status === "submitting" ? "Envoi…" : "Envoyer ma candidature"}
      </button>
    </form>
  );
}
