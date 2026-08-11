import Image from "next/image";
import Link from "next/link";
import { getSession, isStaff } from "@/lib/auth";
import logo from "@/public/logo.png";
import PushSubscribeButton from "./PushSubscribeButton";

const DISCORD_INVITE_URL = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL || "#";

export default async function Header() {
  const session = await getSession();

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/90 shadow-sm backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-3">
          <Image
            src={logo}
            alt="California Law Keepers"
            width={40}
            height={40}
            className="rounded-full ring-1 ring-border"
            priority
          />
          <span className="font-display text-lg font-semibold uppercase tracking-wide">
            California Law Keepers
          </span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-foreground-muted sm:flex">
          <Link href="/" className="transition-colors hover:text-foreground">
            Accueil
          </Link>
          <Link href="/roster" className="transition-colors hover:text-foreground">
            Roster
          </Link>
          <Link href="/galerie" className="transition-colors hover:text-foreground">
            Galerie
          </Link>
          {isStaff(session) && (
            <Link href="/staff" className="transition-colors hover:text-foreground">
              Staff
            </Link>
          )}
          <a
            href={DISCORD_INVITE_URL}
            target="_blank"
            rel="noreferrer"
            className="transition-colors hover:text-foreground"
          >
            Discord
          </a>
        </nav>

        <div className="flex items-center gap-3">
          <PushSubscribeButton />

          {session ? (
            <Link
              href="/profil"
              className="flex items-center gap-2 rounded-full border border-border py-1 pl-1 pr-3 text-sm font-medium transition-colors hover:border-clk-danger"
            >
              {session.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={session.avatarUrl}
                  alt=""
                  className="h-7 w-7 rounded-full"
                />
              ) : (
                <span className="h-7 w-7 rounded-full bg-clk-primary" />
              )}
              {session.username}
            </Link>
          ) : (
            <Link
              href="/api/auth/discord/login"
              className="rounded-full bg-clk-danger px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            >
              Se connecter avec Discord
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
