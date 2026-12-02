"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Float, Lightformer, useTexture } from "@react-three/drei";
import * as THREE from "three";
import COUNTIES from "@/lib/californiaCounties.json";

/**
 * Petit objet 3D des en-têtes de page (PageHeader) :
 * - "badge" : l'insigne CLK, pièce dorée avec le logo, qui tourne lentement et suit la souris ;
 * - "county" : le comté de Los Angeles en relief, contour doré, gyrophare au-dessus du centre-ville.
 * Chargé uniquement côté navigateur (PageAccent), jamais rendu sur le serveur.
 */

export type AccentVariant = "badge" | "county";

function StudioLights() {
  return (
    <>
      <Environment resolution={128} frames={1}>
        <Lightformer intensity={2.4} position={[0, 4, 3]} scale={[8, 3, 1]} rotation={[-Math.PI / 4, 0, 0]} />
        <Lightformer intensity={1.2} position={[-4, 1, 1]} scale={[3, 4, 1]} rotation={[0, Math.PI / 2, 0]} color="#7aa2f7" />
        <Lightformer intensity={1} position={[4, 0, 1]} scale={[3, 3, 1]} rotation={[0, -Math.PI / 2, 0]} color="#c9a24a" />
      </Environment>
      <ambientLight intensity={0.5} />
      <directionalLight position={[-2, 4, 3]} intensity={1.6} />
    </>
  );
}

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

function Badge({ calm }: { calm: boolean }) {
  const logo = useTexture("/logo.png", (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    // Le dessus du cylindre plaque l'image tournée d'un quart de tour : on la remet droite.
    texture.center.set(0.5, 0.5);
    texture.rotation = Math.PI / 2;
  });
  // Tranche dorée + logo sur les deux faces (ordre des groupes du cylindre : tranche, dessus, dessous).
  const materials = useMemo(() => {
    const face = new THREE.MeshStandardMaterial({ map: logo, roughness: 0.45, metalness: 0.15 });
    const rim = new THREE.MeshStandardMaterial({ color: "#c9a24a", metalness: 1, roughness: 0.25 });
    return [rim, face, face];
  }, [logo]);
  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);
  const ref = useSpin(calm, 0.45, [0.15, -0.5]);

  return (
    <Float speed={calm ? 0 : 1.4} rotationIntensity={0} floatIntensity={calm ? 0 : 0.5}>
      <group ref={ref} rotation={[0.15, -0.5, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={materials}>
          <cylinderGeometry args={[1, 1, 0.16, 96]} />
        </mesh>
        {/* Liseré doré en relief autour de chaque face */}
        {[0.081, -0.081].map((z) => (
          <mesh key={z} position={[0, 0, z]}>
            <torusGeometry args={[0.985, 0.03, 16, 96]} />
            <meshStandardMaterial color="#d8b45a" metalness={1} roughness={0.2} />
          </mesh>
        ))}
      </group>
    </Float>
  );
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
  return (
    <Canvas
      frameloop={calm ? "demand" : active ? "always" : "never"}
      dpr={[1, 2]}
      camera={{ position: [0, 0, variant === "badge" ? 4.4 : 4.2], fov: 32 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
    >
      <StudioLights />
      {variant === "badge" ? (
        <Suspense fallback={null}>
          <Badge calm={calm} />
        </Suspense>
      ) : (
        <County calm={calm} />
      )}
    </Canvas>
  );
}
