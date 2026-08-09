"use client";

import { useState, type FormEvent } from "react";

const DEPARTMENTS = ["LAPD", "LASD", "CHP"];

type Status = "idle" | "submitting" | "success" | "error";

export default function RecruitmentForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [department, setDepartment] = useState(DEPARTMENTS[0]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("submitting");

    const form = e.currentTarget;
    const data = new FormData(form);

    const res = await fetch("/api/recrutement/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        department,
        characterName: data.get("characterName"),
        characterAge: data.get("characterAge"),
        experience: data.get("experience"),
        motivation: data.get("motivation"),
        availability: data.get("availability"),
      }),
    });

    if (res.ok) {
      setStatus("success");
      form.reset();
      setDepartment(DEPARTMENTS[0]);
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
        <label className="mb-1.5 block text-sm font-medium">Département visé</label>
        <div className="flex gap-2">
          {DEPARTMENTS.map((dept) => (
            <button
              key={dept}
              type="button"
              onClick={() => setDepartment(dept)}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                department === dept
                  ? "border-clk-danger bg-clk-danger text-white"
                  : "border-border bg-background-elevated hover:border-clk-danger/60"
              }`}
            >
              {dept}
            </button>
          ))}
        </div>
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
        <label htmlFor="characterAge" className="mb-1.5 block text-sm font-medium">
          Âge du personnage
        </label>
        <input
          id="characterAge"
          name="characterAge"
          type="text"
          maxLength={20}
          className="w-full rounded-lg border border-border bg-background-elevated px-3 py-2 text-sm outline-none focus:border-clk-danger/60"
        />
      </div>

      <div>
        <label htmlFor="experience" className="mb-1.5 block text-sm font-medium">
          Expérience RP antérieure
        </label>
        <textarea
          id="experience"
          name="experience"
          rows={3}
          maxLength={1000}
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
          className="w-full rounded-lg border border-border bg-background-elevated px-3 py-2 text-sm outline-none focus:border-clk-danger/60"
        />
      </div>

      <div>
        <label htmlFor="availability" className="mb-1.5 block text-sm font-medium">
          Disponibilités
        </label>
        <input
          id="availability"
          name="availability"
          type="text"
          maxLength={200}
          placeholder="Ex : soirs de semaine, week-ends…"
          className="w-full rounded-lg border border-border bg-background-elevated px-3 py-2 text-sm outline-none focus:border-clk-danger/60"
        />
      </div>

      {status === "error" && (
        <p className="text-sm text-clk-danger">
          Une erreur est survenue lors de l&apos;envoi. Réessaie, ou passe par un ticket Discord.
        </p>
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
