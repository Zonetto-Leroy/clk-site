"use client";

import { createContext, Suspense, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, PerspectiveCamera, View } from "@react-three/drei";
import Coin3D from "./Coin3D";
import StudioLights from "./StudioLights";

/**
 * Insignes 3D des départements (accueil). Une seule toile 3D pour toute la section : chaque carte
 * réserve un emplacement (<View> de drei) où sa pièce est dessinée. Sans WebGL, ou avant que la
 * 3D soit prête, le logo s'affiche en image comme avant.
 */

type Mode = { enabled: boolean; calm: boolean };
const Mode3D = createContext<Mode>({ enabled: false, calm: false });

export function DepartmentCoinsProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>({ enabled: false, calm: false });
  const [visible, setVisible] = useState(false);
  const section = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Détection après le premier rendu (le serveur ne connaît ni WebGL ni les préférences).
    const timer = setTimeout(() => {
      try {
        const canvas = document.createElement("canvas");
        if (!(canvas.getContext("webgl2") || canvas.getContext("webgl"))) return;
      } catch {
        return;
      }
      setMode({ enabled: true, calm: window.matchMedia("(prefers-reduced-motion: reduce)").matches });
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // La toile ne dessine que lorsque la section est à l'écran.
  useEffect(() => {
    if (!section.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "200px 0px" });
    observer.observe(section.current);
    return () => observer.disconnect();
  }, []);

  return (
    <Mode3D.Provider value={mode}>
      <div ref={section}>{children}</div>
      {mode.enabled && (
        <Canvas
          eventSource={document.body}
          // Toujours redessinée tant que la section est visible, même en mode calme : les emplacements
          // suivent le défilement de la page (en mode calme, les pièces restent simplement immobiles).
          frameloop={visible ? "always" : "never"}
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
          // Toile fixe et transparente par-dessus la page, sous l'en-tête du site (z-50) ; les clics passent au travers.
          style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 20 }}
        >
          <View.Port />
        </Canvas>
      )}
    </Mode3D.Provider>
  );
}

/** Insigne d'un département dans sa carte ; `hoverTarget` : élément dont le survol fait tourner la pièce. */
export function DepartmentCoin({ logo, alt }: { logo: string; alt: string }) {
  const { enabled, calm } = useContext(Mode3D);
  const boost = useRef(0);
  const holder = useRef<HTMLDivElement>(null);

  // Survol de la carte entière (parent .group) : la pièce prend de l'élan.
  useEffect(() => {
    const card = holder.current?.closest(".group");
    if (!card) return;
    const enter = () => (boost.current = 1);
    const leave = () => (boost.current = 0);
    card.addEventListener("pointerenter", enter);
    card.addEventListener("pointerleave", leave);
    return () => {
      card.removeEventListener("pointerenter", enter);
      card.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div ref={holder} className="relative h-24 w-24">
      {enabled ? (
        <View className="absolute -inset-3">
          <PerspectiveCamera makeDefault position={[0, 0, 4.6]} fov={32} />
          <StudioLights />
          <Suspense fallback={null}>
            <Coin3D url={logo} calm={calm} speed={0.3} tilt={[0.1, -0.35]} boost={boost} />
          </Suspense>
          <ContactShadows position={[0, -1.3, 0]} opacity={0.5} scale={3.5} blur={2.4} far={2} resolution={128} frames={calm ? 1 : Infinity} color="#000814" />
        </View>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt={alt} className="h-24 w-24 object-contain" />
      )}
    </div>
  );
}
