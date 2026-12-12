"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { Menu, X, Home, Users, Images, Calendar, Radio, FileText, ClipboardList, ShieldCheck, Car, Keyboard, BookOpen, Info, Lightbulb } from "lucide-react";
import DiscordIcon from "./icons/DiscordIcon";

type NavItem = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  external?: boolean;
};
type NavCategory = { label: string; items: NavItem[] };

const DISCORD_INVITE_URL = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL || "#";

function buildCategories(isStaffMember: boolean): NavCategory[] {
  const categories: NavCategory[] = [
    {
      label: "Communauté",
      items: [
        { href: "/", label: "Accueil", icon: Home },
        { href: "/roster", label: "Roster", icon: Users },
        { href: "/galerie", label: "Galerie", icon: Images },
        { href: "/propositions", label: "Propositions", icon: Lightbulb },
      ],
    },
    {
      label: "Jeu",
      items: [
        { href: "/sessions", label: "Sessions", icon: Calendar },
        { href: "/patrouilles", label: "Terminal MDT", icon: Car },
        { href: "/status", label: "Status FiveM", icon: Radio },
      ],
    },
    {
      label: "Astuces",
      items: [
        { href: "/astuces#serveur", label: "Explication du serveur", icon: Info },
        { href: "/astuces", label: "Touches & commandes", icon: Keyboard },
        { href: "/astuces#guides", label: "Guides des scripts", icon: BookOpen },
      ],
    },
    {
      label: "Rejoindre",
      items: [
        { href: "/candidater", label: "Candidater", icon: ClipboardList },
        { href: "/reglement", label: "Règlement", icon: FileText },
      ],
    },
  ];

  if (isStaffMember) {
    categories.push({
      label: "Équipe",
      items: [{ href: "/staff", label: "Espace Staff", icon: ShieldCheck }],
    });
  }

  categories.push({
    label: "Externe",
    items: [{ href: DISCORD_INVITE_URL, label: "Discord", icon: DiscordIcon, external: true }],
  });

  return categories;
}

export default function PublicNav({ isStaffMember }: { isStaffMember: boolean }) {
  const pathname = usePathname();
  const [open, setOpenState] = useState(false);
  // Fermeture animée : le tiroir glisse hors de l'écran avant d'être retiré.
  const [closing, setClosing] = useState(false);
  const setOpen = (next: boolean) => {
    if (next) {
      setClosing(false);
      setOpenState(true);
    } else if (open) {
      setClosing(true);
      window.setTimeout(() => {
        setOpenState(false);
        setClosing(false);
      }, 260);
    }
  };
  // Le header a un backdrop-blur, qui crée un "containing block" pour les
  // descendants position:fixed dans certains navigateurs — le menu se
  // retrouvait coincé dans les dimensions du bandeau du header au lieu de
  // couvrir tout l'écran. On échappe le tiroir via un portail dans <body>,
  // qui n'existe qu'une fois monté côté client.
  const [mounted] = useState(() => typeof document !== "undefined");
  const categories = buildCategories(isStaffMember);

  const drawer = open && (
    <div className="fixed inset-0 z-[60] flex" onClick={() => setOpen(false)} data-lenis-prevent>
          <div
            className={`h-full w-72 overflow-y-auto border-r border-white/[0.06] bg-background/95 p-5 shadow-2xl backdrop-blur-xl ${
              closing ? "clk-drawer-out" : "clk-drawer-in"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between">
              <span className="font-display text-sm font-medium uppercase tracking-wide">Menu</span>
              <button
                onClick={() => setOpen(false)}
                className="text-foreground-muted hover:text-foreground"
                aria-label="Fermer le menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="space-y-6">
              {categories.map((category, index) => (
                <div key={category.label} className="clk-drawer-item" style={{ animationDelay: `${80 + index * 60}ms` }}>
                  <h3 className="px-3 text-xs text-foreground-muted">
                    {category.label}
                  </h3>
                  <div className="mt-2 space-y-0.5">
                    {category.items.map((item) => {
                      const active = !item.external && pathname === item.href;
                      const className = `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${
                        active
                          ? "bg-white/[0.07] font-medium text-foreground"
                          : "text-foreground-muted hover:bg-white/[0.05] hover:text-foreground"
                      }`;
                      const Icon = item.icon;

                      return item.external ? (
                        <a
                          key={item.href}
                          href={item.href}
                          target="_blank"
                          rel="noreferrer"
                          className={className}
                        >
                          <Icon className="h-4 w-4 shrink-0" /> {item.label}
                        </a>
                      ) : (
                        <Link
                          key={item.href}
                          href={item.href}
                          className={className}
                          onClick={() => setOpen(false)}
                        >
                          <Icon className="h-4 w-4 shrink-0" /> {item.label}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </div>
      <div className={`flex-1 bg-black/50 backdrop-blur-[2px] ${closing ? "clk-overlay-out" : "clk-overlay-in"}`} />
    </div>
  );

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 text-sm font-medium text-foreground-muted transition-colors hover:text-foreground"
        aria-label="Ouvrir le menu"
      >
        <Menu className="h-5 w-5" />
        <span className="hidden sm:inline">Menu</span>
      </button>

      {mounted && drawer && createPortal(drawer, document.body)}
    </>
  );
}
