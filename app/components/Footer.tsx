import Image from "next/image";
import logo from "@/public/logo.png";

const DISCORD_INVITE_URL = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL || "#";

export default function Footer() {
  return (
    <footer className="border-t border-border bg-background-elevated py-10 text-center text-sm text-foreground-muted">
      <Image src={logo} alt="" width={40} height={40} className="mx-auto mb-3 rounded-full ring-1 ring-border" />
      <p className="font-display uppercase tracking-wide text-foreground">
        Plus qu&apos;une passion
      </p>
      <p className="mt-2">
        © {new Date().getFullYear()} California Law Keepers —{" "}
        <a
          href={DISCORD_INVITE_URL}
          target="_blank"
          rel="noreferrer"
          className="underline decoration-white/30 underline-offset-4 transition-colors hover:text-foreground"
        >
          Rejoindre le Discord
        </a>
      </p>
    </footer>
  );
}
