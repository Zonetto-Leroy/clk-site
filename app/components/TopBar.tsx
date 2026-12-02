import Link from "next/link";

const DISCORD_INVITE_URL = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL || "#";

export default function TopBar() {
  return (
    <div className="border-b border-white/[0.06] bg-gradient-to-r from-clk-primary via-[#16305f] to-clk-primary text-xs text-white/70">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-1.5 sm:px-6">
        <span>Serveur RP officiel — California Law Keepers</span>
        <div className="flex items-center gap-4">
          <a href={DISCORD_INVITE_URL} target="_blank" rel="noreferrer" className="hover:text-white">
            Rejoindre le Discord
          </a>
          <Link href="/roster" className="hover:text-white">
            Annuaire des membres
          </Link>
        </div>
      </div>
    </div>
  );
}
