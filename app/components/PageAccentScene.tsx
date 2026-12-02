"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, PresentationControls, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import COUNTIES from "@/lib/californiaCounties.json";
import Coin3D from "./Coin3D";
import StudioLights from "./StudioLights";

/**
 * Petit objet 3D des en-têtes de page (PageHeader) :
 * - "badge" : l'insigne CLK, pièce dorée avec le logo, qui tourne lentement et suit la souris ;
 *   on peut le faire tourner à la main (glisser), il revient en place comme sur un ressort ;
 * - "county" : le comté de Los Angeles en relief, contour doré, gyrophare au-dessus du centre-ville.
 * Chargé uniquement côté navigateur (PageAccent), jamais rendu sur le serveur.
 */

export type AccentVariant = "badge" | "county";

/** Rotation lente + inclinaison vers la souris (désactivées en mode calme). */
function useSpin(calm: boolean, speed: number, base: [number, number]) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock, pointer }, delta) => {
    if (calm || !ref.current) return;
    const k = 1 - Math.exp(-delta * 3);
    const targetX = base[0] - pointer.y * 0.25;
    ref.current.rotation.x += (targetX - ref.current.rotation.x) * k;
    ref.current.rotation.y = base[1] + clock.getElapsedTime() * speed + pointer.x * 0.4;
  });
  return ref;
}

const LA_ID = "037";

/** Comté de Los Angeles (polygone principal), centré et mis à l'échelle pour tenir dans ~2,6 unités. */
function useLaCounty() {
  return useMemo(() => {
    const county = (COUNTIES as { id: string; polys: number[][][] }[]).find((c) => c.id === LA_ID)!;
    const main = county.polys.reduce((a, b) => (b.length > a.length ? b : a));
    const cos = Math.cos((34.3 * Math.PI) / 180);
    const raw = main.map(([lon, lat]) => new THREE.Vector2(lon * cos, lat));
    const box = new THREE.Box2().setFromPoints(raw);
    const center = box.getCenter(new THREE.Vector2());
    const size = box.getSize(new THREE.Vector2());
    const scale = 2.6 / Math.max(size.x, size.y);
    const toLocal = (p: THREE.Vector2) => p.clone().sub(center).multiplyScalar(scale);
    const pts = raw.map(toLocal);
    if (pts[0].equals(pts[pts.length - 1])) pts.pop();
    const geometry = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.3, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 });
    geometry.translate(0, 0, -0.15);
    const downtown = toLocal(new THREE.Vector2(-118.25 * cos, 34.05));
    return { geometry, edges: new THREE.EdgesGeometry(geometry, 30), downtown };
  }, []);
}

function County({ calm }: { calm: boolean }) {
  const { geometry, edges, downtown } = useLaCounty();
  useEffect(
    () => () => {
      geometry.dispose();
      edges.dispose();
    },
    [geometry, edges]
  );
  const ref = useSpin(calm, 0.18, [-0.95, 0]);
  const bulb = useRef<THREE.MeshBasicMaterial>(null);
  const light = useRef<THREE.PointLight>(null);

  useFrame(({ clock }) => {
    if (calm) return;
    const t = clock.getElapsedTime() % 1.4;
    const red = t < 0.7;
    const local = t % 0.7;
    const flash = local < 0.08 || (local > 0.16 && local < 0.24) ? 1 : 0.3;
    const color = red ? "#ff2a3d" : "#2f6bff";
    bulb.current?.color.set(color).multiplyScalar(0.6 + flash);
    if (light.current) {
      light.current.color.set(color);
      light.current.intensity = 1 + flash * 4;
    }
  });

  return (
    <group ref={ref} rotation={[-0.95, 0, 0]}>
      <mesh geometry={geometry}>
        <meshStandardMaterial color="#3f72e6" emissive="#1d3b72" emissiveIntensity={0.5} metalness={0.3} roughness={0.45} />
      </mesh>
      <lineSegments geometry={edges}>
        <lineBasicMaterial color="#c9a24a" transparent opacity={0.7} />
      </lineSegments>
      {/* Gyrophare : la carte est couchée, l'axe z local pointe vers le haut. */}
      <group position={[downtown.x, downtown.y, 0.17]}>
        <mesh position={[0, 0, 0.25]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.01, 0.01, 0.5, 6]} />
          <meshBasicMaterial color="#9fc0ff" transparent opacity={0.6} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, 0.52]}>
          <sphereGeometry args={[0.06, 20, 20]} />
          <meshBasicMaterial ref={bulb} color="#ff2a3d" toneMapped={false} />
        </mesh>
        <pointLight ref={light} position={[0, 0, 0.7]} distance={2} decay={1.5} intensity={calm ? 3 : 1} color="#ff2a3d" />
      </group>
    </group>
  );
}

export default function PageAccentScene({ variant, calm, active }: { variant: AccentVariant; calm: boolean; active: boolean }) {
  const badge = variant === "badge";
  return (
    <Canvas
      frameloop={calm ? "demand" : active ? "always" : "never"}
      dpr={[1, 2]}
      camera={{ position: [0, 0, badge ? 4.4 : 4.2], fov: 32 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
    >
      <StudioLights />
      {/* Glisser pour faire tourner l'objet : il revient en place tout seul (ressort). */}
      <PresentationControls enabled={!calm} snap global={false} cursor speed={1.4} polar={[-0.5, 0.5]} azimuth={[-1, 1]}>
        {badge ? (
          <Suspense fallback={null}>
            <Coin3D url="/logo.png" calm={calm} />
          </Suspense>
        ) : (
          <County calm={calm} />
        )}
      </PresentationControls>
      {!calm && (
        <Sparkles count={badge ? 22 : 16} scale={[3.2, 2.6, 1.5]} size={2.2} speed={0.35} opacity={0.7} color={badge ? "#e8c26a" : "#9fc0ff"} />
      )}
      <ContactShadows position={[0, -1.35, 0]} opacity={0.55} scale={4} blur={2.6} far={2.4} resolution={256} frames={calm ? 1 : Infinity} color="#000814" />
    </Canvas>
  );
}
