import Image from "next/image";
import Link from "next/link";
import { getSession, isStaff } from "@/lib/auth";
import logo from "@/public/logo.png";
import PushSubscribeButton from "./PushSubscribeButton";
import PublicNav from "./PublicNav";

export default async function Header() {
  const session = await getSession();

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur">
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
          <span className="hidden font-display text-lg font-medium uppercase tracking-wide sm:inline">
            California Law Keepers
          </span>
        </Link>

        <PublicNav isStaffMember={isStaff(session)} />

        <div className="flex items-center gap-3">
          <PushSubscribeButton />

          {session ? (
            <Link
              href="/profil"
              className="flex items-center gap-2 rounded-lg border border-border py-1 pl-1 pr-3 text-sm font-medium transition-colors hover:bg-white/[0.06]"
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
              {session.displayName}
            </Link>
          ) : (
            <Link
              href="/api/auth/discord/login"
              className="whitespace-nowrap rounded-lg bg-clk-action px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#bb3339]"
            >
              <span className="sm:hidden">Connexion</span>
              <span className="hidden sm:inline">Se connecter avec Discord</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
