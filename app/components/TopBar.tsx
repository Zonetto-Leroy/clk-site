import Link from "next/link";

const DISCORD_INVITE_URL = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL || "#";

export default function TopBar() {
  // Masqué sur téléphone : ses liens sont aussi dans le menu.
  return (
    <div className="hidden border-b border-border bg-background-elevated text-xs text-foreground-muted sm:block">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-1.5 sm:px-6">
        <span>Serveur RP officiel — California Law Keepers</span>
        <div className="flex items-center gap-4">
          <a href={DISCORD_INVITE_URL} target="_blank" rel="noreferrer" className="transition-colors hover:text-foreground">
            Rejoindre le Discord
          </a>
          <Link href="/roster" className="transition-colors hover:text-foreground">
            Annuaire des membres
          </Link>
        </div>
      </div>
    </div>
  );
}
