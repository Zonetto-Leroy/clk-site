import type { ReactNode } from "react";

/** Panneau du terminal : bandeau de titre façon CAD + contenu qui occupe la hauteur restante. */
export default function Panel({
  title,
  right,
  children,
  className = "",
}: {
  title: string;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`flex min-h-0 flex-col bg-background-elevated ${className}`}>
      <header className="flex h-8 shrink-0 items-center justify-between gap-2 border-b border-border bg-background px-3 font-mono text-[0.68rem] uppercase tracking-widest">
        <h2 className="font-semibold text-clk-gold">{title}</h2>
        {right && <div className="flex items-center gap-2 normal-case tracking-normal">{right}</div>}
      </header>
      {children}
    </section>
  );
}
