"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Lenis from "lenis";

// Pages plein écran (terminal MDT) : défilement natif et aucune apparition au défilement.
const FULLSCREEN_ROUTES = ["/patrouilles"];

// Ce qui apparaît au défilement, en plus de tout élément marqué data-reveal : les sections et les
// cartes des grilles. Les éléments déjà à l'écran au chargement ne sont pas touchés (pas de clignement).
const AUTO_REVEAL = "main section:not([data-no-reveal]), main .grid > *, main article";
const STAGGER_MS = 80;
const MAX_STAGGER = 6;

/** Défilement doux (Lenis) : molette et pavé tactile glissent au lieu de sauter. */
function useSmoothScroll(pathname: string) {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (FULLSCREEN_ROUTES.includes(pathname)) return;
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      autoRaf: true,
      anchors: true,
      allowNestedScroll: true, // listes et fenêtres de discussion gardent leur propre défilement
      respectReducedMotion: true,
    });
    lenisRef.current = lenis;
    return () => {
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [pathname]);
}

/**
 * Apparition au défilement : les éléments encore sous l'écran montent et se dévoilent en cascade
 * quand ils arrivent. Animation faite en JavaScript (Web Animations), sans jamais toucher aux
 * attributs ni aux classes des éléments : la page rendue par le serveur et celle que React
 * reprend restent identiques (aucune erreur d'hydratation, même sur les pages chargées en
 * plusieurs morceaux).
 */
function useReveal(pathname: string) {
  useEffect(() => {
    if (FULLSCREEN_ROUTES.includes(pathname)) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const seen = new WeakSet<Element>();
    const hidden = calm
      ? { opacity: 0 }
      : { opacity: 0, transform: "translateY(32px)", filter: "blur(6px)" };
    const shown = calm ? { opacity: 1 } : { opacity: 1, transform: "none", filter: "none" };

    const observer = new IntersectionObserver(
      (entries) => {
        // Cascade : les éléments qui entrent ensemble arrivent l'un après l'autre.
        entries
          .filter((e) => e.isIntersecting)
          .forEach((entry, i) => {
            observer.unobserve(entry.target);
            entry.target.animate([hidden, shown], {
              duration: calm ? 400 : 900,
              delay: Math.min(i, MAX_STAGGER) * STAGGER_MS,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              fill: "backwards",
            });
          });
      },
      // Déclenché un peu avant l'entrée à l'écran : l'élément est déjà masqué quand il apparaît.
      { rootMargin: "0px 0px 15% 0px", threshold: 0 }
    );

    const mark = () => {
      const limit = window.innerHeight;
      document.querySelectorAll<HTMLElement>(`${AUTO_REVEAL}, main [data-reveal]`).forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        // Déjà à l'écran au chargement : rien à faire (la transition de page l'a animé).
        if (el.getBoundingClientRect().top < limit) return;
        observer.observe(el);
      });
    };

    // Après le rendu de la page, puis à chaque contenu ajouté (listes chargées plus tard…).
    const frame = requestAnimationFrame(mark);
    const mutations = new MutationObserver(() => mark());
    const main = document.querySelector("main");
    if (main) mutations.observe(main, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(frame);
      mutations.disconnect();
      observer.disconnect();
    };
  }, [pathname]);
}

/** Barre fine en haut de l'écran dès le clic sur un lien interne, jusqu'à l'arrivée de la page. */
function NavProgress({ pathname }: { pathname: string }) {
  const [state, setState] = useState<{ width: number; visible: boolean }>({ width: 0, visible: false });
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as HTMLElement).closest("a");
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname.startsWith("/api/")) return;
      if (url.pathname === window.location.pathname) return;
      clearTimers();
      setState({ width: 12, visible: true });
      // Avance de plus en plus lentement tant que la page n'est pas arrivée.
      [[150, 45], [600, 70], [1500, 85], [3500, 92]].forEach(([delay, width]) => {
        timers.current.push(window.setTimeout(() => setState({ width, visible: true }), delay));
      });
    };
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      clearTimers();
    };
  }, []);

  // Page arrivée : la barre se remplit puis disparaît.
  useEffect(() => {
    clearTimers();
    const finish = window.setTimeout(() => setState((s) => (s.visible ? { width: 100, visible: true } : s)), 0);
    const hide = window.setTimeout(() => setState({ width: 0, visible: false }), 450);
    timers.current.push(finish, hide);
  }, [pathname]);

  return (
    <div
      aria-hidden="true"
      className="clk-nav-progress"
      style={{ width: `${state.width}%`, opacity: state.visible ? 1 : 0 }}
    />
  );
}

/** Couche de mouvement du site : défilement doux, apparitions au défilement, barre de navigation. */
export default function MotionLayer() {
  const pathname = usePathname();
  useSmoothScroll(pathname);
  useReveal(pathname);
  return <NavProgress pathname={pathname} />;
}
