import { redirect } from "next/navigation";
import { getSession, isStaff } from "@/lib/auth";
import { getServerStatus, getResources } from "@/lib/txadmin";
import RestartButton from "./RestartButton";

export default async function StaffTxAdminPage() {
  const session = await getSession();
  if (!session) redirect("/api/auth/discord/login");

  if (!isStaff(session)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
        <h1 className="font-display text-3xl font-semibold uppercase tracking-wide">Accès réservé</h1>
        <p className="mt-4 text-foreground-muted">
          Cette section est réservée à l&apos;équipe CLK.
        </p>
      </div>
    );
  }

  const [status, resourceGroups] = await Promise.all([getServerStatus(), getResources()]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <div className="mb-10">
        <span className="inline-flex items-center rounded-full border border-clk-primary/40 bg-clk-primary/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-clk-primary">
          Équipe CLK
        </span>
        <h1 className="mt-4 font-display text-3xl font-semibold uppercase tracking-wide">
          Serveur FiveM (txAdmin)
        </h1>
      </div>

      <section className="mb-10 rounded-2xl border border-border bg-background-elevated p-5">
        {status ? (
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
            <div className="flex items-center gap-2">
              <span
                className={`h-2.5 w-2.5 rounded-full ${status.online ? "bg-clk-success" : "bg-clk-danger"}`}
              />
              <span className="text-sm font-semibold">{status.online ? "En ligne" : "Hors ligne"}</span>
            </div>
            {status.projectName && (
              <div className="text-sm text-foreground-muted">
                Projet : <span className="text-foreground">{status.projectName}</span>
              </div>
            )}
            {status.playerCount !== null && (
              <div className="text-sm text-foreground-muted">
                Joueurs :{" "}
                <span className="text-foreground">
                  {status.playerCount}
                  {status.playerSlots !== null ? ` / ${status.playerSlots}` : ""}
                </span>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-foreground-muted">
            Statut indisponible — vérifie que <code>TXADMIN_URL</code> et <code>TXADMIN_API_TOKEN</code>{" "}
            sont configurés (et que <code>TXHOST_API_TOKEN</code> correspond côté serveur FiveM).
          </p>
        )}

        <div className="mt-4">
          <RestartButton />
        </div>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold uppercase tracking-wide">Ressources</h2>

        {resourceGroups ? (
          <div className="mt-4 space-y-6">
            {resourceGroups.map((group) => (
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
                        <div className="truncate text-sm font-medium">{res.name}</div>
                        {(res.author || res.version) && (
                          <div className="truncate text-xs text-foreground-muted">
                            {res.author} {res.version}
                          </div>
                        )}
                      </div>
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
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-foreground-muted">
            Liste des ressources indisponible — vérifie que <code>TXADMIN_URL</code>,{" "}
            <code>TXADMIN_USERNAME</code> et <code>TXADMIN_PASSWORD</code> sont configurés et que le
            serveur est en ligne.
          </p>
        )}
      </section>
    </div>
  );
}
