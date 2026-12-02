"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Float, useTexture } from "@react-three/drei";
import * as THREE from "three";

/**
 * Insigne 3D : pièce à tranche dorée, avec un logo rond (CLK ou département) sur les deux faces.
 * Tourne lentement, s'incline vers la souris ; `boost` (0 à 1) accélère la rotation, par exemple au
 * survol d'une carte. Immobile en mode calme (« réduire les animations »).
 */
export default function Coin3D({
  url,
  calm,
  speed = 0.45,
  tilt = [0.15, -0.5],
  boost,
}: {
  url: string;
  calm: boolean;
  speed?: number;
  tilt?: [number, number];
  boost?: RefObject<number>;
}) {
  const logo = useTexture(url, (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    // Le dessus du cylindre plaque l'image tournée d'un quart de tour : on la remet droite.
    texture.center.set(0.5, 0.5);
    texture.rotation = Math.PI / 2;
  });
  // Tranche dorée + logo sur les deux faces (ordre des groupes du cylindre : tranche, dessus, dessous).
  const materials = useMemo(() => {
    const face = new THREE.MeshPhysicalMaterial({ map: logo, roughness: 0.35, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.15 });
    const rim = new THREE.MeshStandardMaterial({ color: "#c9a24a", metalness: 1, roughness: 0.22 });
    return [rim, face, face];
  }, [logo]);
  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);

  const group = useRef<THREE.Group>(null);
  const angle = useRef(tilt[1]);
  const extra = useRef(0);

  useFrame(({ pointer }, delta) => {
    if (calm || !group.current) return;
    const k = 1 - Math.exp(-delta * 3);
    // Survol : élan qui retombe en douceur.
    extra.current += ((boost?.current ?? 0) * 6 - extra.current) * (1 - Math.exp(-delta * 4));
    angle.current += delta * (speed + extra.current);
    group.current.rotation.y = angle.current + pointer.x * 0.35;
    const targetX = tilt[0] - pointer.y * 0.25;
    group.current.rotation.x += (targetX - group.current.rotation.x) * k;
  });

  return (
    <Float speed={calm ? 0 : 1.4} rotationIntensity={0} floatIntensity={calm ? 0 : 0.5}>
      <group ref={group} rotation={[tilt[0], tilt[1], 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={materials}>
          <cylinderGeometry args={[1, 1, 0.16, 96]} />
        </mesh>
        {/* Liseré doré en relief autour de chaque face */}
        {[0.081, -0.081].map((z) => (
          <mesh key={z} position={[0, 0, z]}>
            <torusGeometry args={[0.985, 0.03, 16, 96]} />
            <meshStandardMaterial color="#d8b45a" metalness={1} roughness={0.18} />
          </mesh>
        ))}
      </group>
    </Float>
  );
}
