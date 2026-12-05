import { Suspense } from "react";
import { availableImages, loadPhotos, loadVehicules } from "@/lib/ressources/vehicules";
import VehiculesExplorer from "./VehiculesExplorer";

export const metadata = { title: "Véhicules · Ressources · Staff CLK" };

/** Liste des véhicules du serveur (accès staff vérifié par le layout de la catégorie). */
export default async function VehiculesPage() {
  const [data, images, photos] = await Promise.all([loadVehicules(), availableImages(), loadPhotos()]);

  if (!data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-clk-danger/30 bg-background-elevated p-6 text-sm text-foreground-muted">
          Fichier <code className="font-mono text-foreground">data/ressources/vehicules.json</code> absent ou illisible.
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      {/* useSearchParams (filtres dans l'URL) demande une limite Suspense. */}
      <Suspense>
        <VehiculesExplorer data={data} images={images} photos={photos} />
      </Suspense>
    </div>
  );
}
