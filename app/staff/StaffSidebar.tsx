"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ComponentType } from "react";
import { Home, MessageSquare, ServerCog, ScrollText, UserX, CalendarDays, Megaphone, Menu, X, Bot, Car, LibraryBig } from "lucide-react";
import DiscordIcon from "@/app/components/icons/DiscordIcon";
import { RESSOURCES } from "./ressources/pages";

const RESSOURCE_ICONS = { car: Car };

type NavItem = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  external?: boolean;
};
type NavCategory = { label: string; items: NavItem[] };

const DISCORD_INVITE_URL = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL || "#";

const NAV_CATEGORIES: NavCategory[] = [
  {
    label: "Équipe",
    items: [
      { href: "/staff", label: "Vue d'ensemble", icon: Home },
      { href: "/staff/annonces", label: "Annonces", icon: Megaphone },
      { href: "/staff/messagerie", label: "Messagerie", icon: MessageSquare },
      { href: "/staff/sessions", label: "Sessions RP", icon: CalendarDays },
      { href: "/staff/absences", label: "Absences", icon: UserX },
    ],
  },
  {
    label: "Serveur",
    items: [
      { href: "/staff/txadmin", label: "txAdmin", icon: ServerCog },
      { href: "/staff/bot", label: "Bot Discord", icon: Bot },
    ],
  },
  {
    label: "Ressources",
    items: [
      { href: "/staff/ressources", label: "Toutes les ressources", icon: LibraryBig },
      // Une entrée par page déclarée dans app/staff/ressources/pages.ts
      ...RESSOURCES.map((page) => ({ href: page.href, label: page.label, icon: RESSOURCE_ICONS[page.icon] })),
      { href: "/reglement", label: "Règlement public", icon: ScrollText },
    ],
  },
  {
    label: "Externe",
    items: [{ href: DISCORD_INVITE_URL, label: "Discord", icon: DiscordIcon, external: true }],
  },
];

export default function StaffSidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const nav = (
    <nav className="space-y-6">
      {NAV_CATEGORIES.map((category) => (
        <div key={category.label}>
          <h3 className="px-3 text-xs font-semibold uppercase tracking-wide text-foreground-muted">
            {category.label}
          </h3>
          <div className="mt-2 space-y-0.5">
            {category.items.map((item) => {
              const active = !item.external && pathname === item.href;
              const className = `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${
                active
                  ? "bg-clk-danger/10 font-medium text-clk-danger"
                  : "text-foreground-muted hover:bg-background-elevated hover:text-foreground"
              }`;
              const Icon = item.icon;

              return item.external ? (
                <a key={item.href} href={item.href} target="_blank" rel="noreferrer" className={className}>
                  <Icon className="h-4 w-4 shrink-0" /> {item.label}
                </a>
              ) : (
                <Link key={item.href} href={item.href} className={className} onClick={() => setOpen(false)}>
                  <Icon className="h-4 w-4 shrink-0" /> {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <>
      <div className="flex items-center border-b border-border px-4 py-3 md:hidden">
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 text-sm font-medium text-foreground-muted hover:text-foreground"
          aria-label="Ouvrir le menu staff"
        >
          <Menu className="h-5 w-5" /> Menu Staff
        </button>
      </div>

      <aside className="hidden w-56 shrink-0 border-r border-border px-3 py-8 md:block">{nav}</aside>

      {open && (
        <div className="fixed inset-0 z-50 flex md:hidden" onClick={() => setOpen(false)}>
          <div
            className="h-full w-64 overflow-y-auto bg-background p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-semibold uppercase tracking-wide">Menu Staff</span>
              <button
                onClick={() => setOpen(false)}
                className="text-xl text-foreground-muted hover:text-foreground"
                aria-label="Fermer le menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {nav}
          </div>
          <div className="flex-1 bg-black/50" />
        </div>
      )}
    </>
  );
}
