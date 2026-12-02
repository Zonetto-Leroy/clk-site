import { fetchGalleryImages } from "@/lib/discord";
import GalleryGrid from "./GalleryGrid";
import PageHeader from "@/app/components/PageHeader";

const TRAILER_YOUTUBE_ID = process.env.NEXT_PUBLIC_TRAILER_YOUTUBE_ID;

export default async function GaleriePage() {
  const galleryChannelId = process.env.GALLERY_CHANNEL_ID;
  const images = galleryChannelId ? await fetchGalleryImages(galleryChannelId) : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <PageHeader
        eyebrow="Communauté"
        title="Galerie"
        description="Le meilleur de California Law Keepers en images, relayé depuis #galerie."
      />

      {TRAILER_YOUTUBE_ID && (
        <section className="mb-14">
          <div className="aspect-video overflow-hidden rounded-xl border border-border">
            <iframe
              src={`https://www.youtube.com/embed/${TRAILER_YOUTUBE_ID}`}
              title="Trailer California Law Keepers"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full"
            />
          </div>
        </section>
      )}

      {images.length > 0 ? (
        <GalleryGrid images={images} />
      ) : (
        <p className="text-center text-sm text-foreground-muted">
          Aucune image pour le moment — poste une photo dans #galerie sur Discord.
        </p>
      )}
    </div>
  );
}
