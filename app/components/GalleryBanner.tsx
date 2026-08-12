import { fetchGalleryImages } from "@/lib/discord";

/** Bannière décorative : une photo au hasard parmi la galerie #galerie. */
export default async function GalleryBanner({ className }: { className?: string }) {
  const channelId = process.env.GALLERY_CHANNEL_ID;
  if (!channelId) return null;

  const images = await fetchGalleryImages(channelId, 30);
  if (images.length === 0) return null;

  const image = images[Math.floor(Math.random() * images.length)];

  return (
    <div className={`overflow-hidden rounded-2xl ${className ?? ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image.src} alt={image.alt} className="h-40 w-full object-cover sm:h-56" />
    </div>
  );
}
