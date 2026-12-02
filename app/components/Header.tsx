import Image from "next/image";
import Link from "next/link";
import { getSession, isStaff } from "@/lib/auth";
import logo from "@/public/logo.png";
import PushSubscribeButton from "./PushSubscribeButton";
import PublicNav from "./PublicNav";

export default async function Header() {
  const session = await getSession();

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-background/60 shadow-[0_8px_30px_rgb(0_0_0/0.25)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="group flex items-center gap-3">
          <Image
            src={logo}
            alt="California Law Keepers"
            width={40}
            height={40}
            className="rounded-full ring-1 ring-clk-gold/40 transition-transform duration-500 group-hover:rotate-[-8deg] group-hover:scale-105"
            priority
          />
          <span className="font-display text-lg font-semibold uppercase tracking-wide">
            California Law Keepers
          </span>
        </Link>

        <PublicNav isStaffMember={isStaff(session)} />

        <div className="flex items-center gap-3">
          <PushSubscribeButton />

          {session ? (
            <Link
              href="/profil"
              className="flex items-center gap-2 rounded-full border border-border bg-white/[0.03] py-1 pl-1 pr-3 text-sm font-medium hover:border-clk-accent/60 hover:bg-white/[0.06]"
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
              className="rounded-full bg-clk-danger px-4 py-2 text-sm font-semibold text-white shadow-[0_0_24px_rgb(229_72_77/0.35)] hover:-translate-y-px hover:shadow-[0_0_32px_rgb(229_72_77/0.55)]"
            >
              Se connecter avec Discord
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
