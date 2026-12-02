"use client";

import { Environment, Lightformer } from "@react-three/drei";

/** Éclairage studio des petits objets 3D (insignes, comté) : reflets doux générés sur place, aucun fichier HDR. */
export default function StudioLights() {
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
