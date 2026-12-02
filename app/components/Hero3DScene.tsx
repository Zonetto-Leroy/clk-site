"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Billboard,
  Bvh,
  ContactShadows,
  Environment,
  Lightformer,
  PerformanceMonitor,
  PresentationControls,
  Sparkles,
} from "@react-three/drei";
import * as THREE from "three";
import COUNTIES from "@/lib/californiaCounties.json";

/**
 * Fond 3D de l'accueil : la Californie en relief, comté par comté (tracés US Census, domaine public,
 * lib/californiaCounties.json). Le comté de Los Angeles, juridiction de CLK, ressort en bleu ; un
 * gyrophare pulse au-dessus de la ville. Au chargement, les comtés montent en vague depuis LA.
 * Chargé uniquement côté navigateur (Hero3D), jamais rendu sur le serveur.
 */

type CountyData = { id: string; name: string; polys: number[][][] };
type County = {
  id: string;
  name: string;
  geometry: THREE.ExtrudeGeometry;
  edges: THREE.EdgesGeometry;
  height: number;
  kind: "la" | "near" | "base";
  center: THREE.Vector3; // centre du comté au niveau du sol
  delay: number; // retard de la montée (vague partant de LA)
};

// Projection simple, corrigée de la latitude : 1 unité = 1 degré de latitude (~111 km).
const LON0 = -119.3;
const LAT0 = 37.25;
const COS_LAT0 = Math.cos((LAT0 * Math.PI) / 180);
const project = (lon: number, lat: number) =>
  new THREE.Vector2((lon - LON0) * COS_LAT0, lat - LAT0);

const LA_ID = "037";
const NEAR_IDS = new Set(["111", "059", "071", "065", "029"]); // Ventura, Orange, San Bernardino, Riverside, Kern
const DOWNTOWN_LA = project(-118.25, 34.05);
const HEIGHT = { la: 0.7, near: 0.19, base: 0.13 };
const RISE_DURATION = 1.1;

const COLORS = {
  la: { color: "#3f72e6", emissive: "#1d3b72" },
  near: { color: "#25365a", emissive: "#000000" },
  base: { color: "#1f2a40", emissive: "#000000" },
};

/** Petite variation de hauteur stable par comté (effet « tuiles » de la carte). */
function jitter(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 997;
  return (h / 997) * 0.07;
}

function buildCounties(): County[] {
  return (COUNTIES as CountyData[]).flatMap((c) => {
    const shapes = c.polys.map((ring) => {
      const pts = ring.map(([lon, lat]) => project(lon, lat));
      if (pts.length > 2 && pts[0].equals(pts[pts.length - 1])) pts.pop();
      return new THREE.Shape(pts);
    });
    // Polygone principal = le plus grand ; les autres sont des îles (Channel Islands, baie…),
    // posées à plat pour ne pas se dresser en colonnes dans l'océan.
    const area = (s: THREE.Shape) => Math.abs(THREE.ShapeUtils.area(s.getPoints()));
    const main = shapes.reduce((a, b) => (area(b) > area(a) ? b : a));
    const islands = shapes.filter((s) => s !== main);

    const kind: County["kind"] = c.id === LA_ID ? "la" : NEAR_IDS.has(c.id) ? "near" : "base";
    const mid = new THREE.Box2().setFromPoints(main.getPoints()).getCenter(new THREE.Vector2());
    const delay = mid.distanceTo(DOWNTOWN_LA) * 0.11;

    const make = (list: THREE.Shape[], height: number, partKind: County["kind"], suffix: string): County => {
      const geometry = new THREE.ExtrudeGeometry(list, { depth: 1, bevelEnabled: false });
      return {
        id: c.id + suffix,
        name: c.name,
        geometry,
        edges: new THREE.EdgesGeometry(geometry, 25),
        height,
        kind: partKind,
        center: new THREE.Vector3(mid.x, 0, -mid.y),
        delay,
      };
    };

    const parts = [make([main], HEIGHT[kind] + (kind === "base" ? jitter(c.id) : 0), kind, "")];
    if (islands.length) parts.push(make(islands, HEIGHT.base * 0.6, "base", "-iles"));
    return parts;
  });
}

const easeOutCubic = (p: number) => 1 - Math.pow(1 - p, 3);

type Hover = { name: string; x: number; y: number } | null;

function CaliforniaMap({
  calm,
  mobile,
  onHover,
}: {
  calm: boolean;
  mobile: boolean;
  onHover: (h: Hover) => void;
}) {
  const counties = useMemo(() => buildCounties(), []);
  const root = useRef<THREE.Group>(null);
  const groups = useRef<(THREE.Group | null)[]>([]);
  const materials = useMemo(
    () =>
      counties.map(
        (c) =>
          new THREE.MeshStandardMaterial({
            color: COLORS[c.kind].color,
            emissive: COLORS[c.kind].emissive,
            emissiveIntensity: c.kind === "la" ? 0.6 : 0,
            roughness: 0.55,
            metalness: 0.25,
          }),
      ),
    [counties],
  );
  const edgeMaterial = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: "#c9a24a",
        transparent: true,
        opacity: 0.45,
      }),
    [],
  );
  const hovered = useRef<number | null>(null);
  const start = useRef<number | null>(null);

  useEffect(
    () => () => {
      counties.forEach((c) => {
        c.geometry.dispose();
        c.edges.dispose();
      });
      materials.forEach((m) => m.dispose());
      edgeMaterial.dispose();
    },
    [counties, materials, edgeMaterial],
  );

  useFrame(({ clock, pointer }, delta) => {
    const t = clock.getElapsedTime();
    if (start.current === null) start.current = t;
    const elapsed = t - start.current;

    counties.forEach((c, i) => {
      const g = groups.current[i];
      if (!g) return;
      // Montée en vague depuis LA, puis léger soulèvement du comté survolé.
      const rise = calm
        ? 1
        : easeOutCubic(
            Math.min(1, Math.max(0, (elapsed - c.delay) / RISE_DURATION)),
          );
      const lift = hovered.current === i ? 1.35 : 1;
      const target = Math.max(0.001, c.height * rise * lift);
      g.scale.z +=
        (target - g.scale.z) * (calm ? 1 : 1 - Math.exp(-delta * 12));
      const m = materials[i];
      const glow = hovered.current === i ? 0.35 : c.kind === "la" ? 0.6 : 0;
      m.emissiveIntensity +=
        (glow - m.emissiveIntensity) * (calm ? 1 : 1 - Math.exp(-delta * 8));
      if (hovered.current === i && c.kind !== "la") m.emissive.set("#1d3b72");
      else if (c.kind !== "la" && m.emissiveIntensity < 0.01)
        m.emissive.set("#000000");
    });

    // Balancement lent + parallaxe douce à la souris.
    if (root.current && !calm) {
      const k = 1 - Math.exp(-delta * 2.5);
      const ry = Math.sin(t * 0.12) * 0.05 + pointer.x * 0.1;
      const rx = -pointer.y * 0.04;
      root.current.rotation.y += (ry - root.current.rotation.y) * k;
      root.current.rotation.x += (rx - root.current.rotation.x) * k;
    }
  });

  return (
    <group ref={root}>
      {counties.map((c, i) => (
        <group
          key={c.id}
          ref={(el) => {
            groups.current[i] = el;
          }}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[1, 1, calm ? c.height : 0.001]}
        >
          <mesh
            geometry={c.geometry}
            material={materials[i]}
            castShadow={!mobile}
            receiveShadow={!mobile}
            onPointerOver={(e) => {
              e.stopPropagation();
              hovered.current = i;
              document.body.style.cursor = "pointer";
            }}
            onPointerMove={(e) => {
              e.stopPropagation();
              if (c.kind !== "la")
                onHover({
                  name: c.name,
                  x: e.nativeEvent.offsetX,
                  y: e.nativeEvent.offsetY,
                });
            }}
            onPointerOut={() => {
              if (hovered.current === i) hovered.current = null;
              onHover(null);
              document.body.style.cursor = "";
            }}
          />
          <lineSegments geometry={c.edges} material={edgeMaterial} />
        </group>
      ))}
      <Beacon calm={calm} />
    </group>
  );
}

/** Étiquette « LOS ANGELES » dessinée dans une texture (reste nette, aucune police à télécharger). */
function useLabelTexture(text: string) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "rgba(7, 11, 21, 0.72)";
    ctx.beginPath();
    ctx.roundRect(8, 24, 496, 80, 40);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "600 44px Oswald, 'Arial Narrow', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.letterSpacing = "8px";
    ctx.fillText(text, 256, 66);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, [text]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

/** Gyrophare au-dessus du centre de Los Angeles : faisceau, lumière rouge/bleu, ondes au sol. */
function Beacon({ calm }: { calm: boolean }) {
  const light = useRef<THREE.PointLight>(null);
  const bulb = useRef<THREE.MeshBasicMaterial>(null);
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const top = HEIGHT.la + 0.005;
  const x = DOWNTOWN_LA.x;
  const z = -DOWNTOWN_LA.y;
  const red = useMemo(() => new THREE.Color("#ff2a3d"), []);
  const blue = useMemo(() => new THREE.Color("#2f6bff"), []);
  const mix = useMemo(() => new THREE.Color(), []);
  const label = useLabelTexture("LOS ANGELES");

  useFrame(({ clock }) => {
    if (calm) return;
    const t = clock.getElapsedTime();
    // Alternance rouge / bleu, avec des éclats courts comme une rampe de police.
    const phase = t % 1.4;
    const isRed = phase < 0.7;
    const local = phase % 0.7;
    const flash = local < 0.08 || (local > 0.16 && local < 0.24) ? 1 : 0.25;
    mix.copy(isRed ? red : blue);
    if (light.current) {
      light.current.color.copy(mix);
      light.current.intensity = 2 + flash * 6;
    }
    if (bulb.current)
      bulb.current.color.copy(mix).multiplyScalar(0.6 + flash * 1.4);

    rings.current.forEach((ring, i) => {
      if (!ring) return;
      const p = (t * 0.45 + i * 0.5) % 1;
      const s = 0.2 + p * 2.6;
      ring.scale.set(s, s, s);
      (ring.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.55;
    });
  });

  return (
    <group position={[x, 0, z]}>
      <pointLight
        ref={light}
        position={[0, top + 0.9, 0]}
        color="#ff2a3d"
        intensity={calm ? 4 : 2}
        distance={3}
        decay={1.6}
      />
      <mesh position={[0, top + 0.55, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 1.1, 8]} />
        <meshBasicMaterial
          color="#9fc0ff"
          transparent
          opacity={0.5}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, top + 1.12, 0]}>
        <sphereGeometry args={[0.07, 24, 24]} />
        <meshBasicMaterial ref={bulb} color="#ff2a3d" toneMapped={false} />
      </mesh>
      {!calm &&
        [0, 1].map((i) => (
          <mesh
            key={i}
            ref={(el) => {
              rings.current[i] = el;
            }}
            position={[0, top, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[0.18, 0.21, 64]} />
            <meshBasicMaterial
              color="#7aa2f7"
              transparent
              opacity={0}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        ))}
      {!calm && (
        <Sparkles count={36} scale={[1.6, 1.4, 1.6]} position={[0, top + 0.7, 0]} size={2.6} speed={0.45} opacity={0.8} color="#ffd9a0" />
      )}
      <Billboard position={[0, top + 1.42, 0]}>
        <mesh raycast={() => null}>
          <planeGeometry args={[1.2, 0.3]} />
          <meshBasicMaterial
            map={label}
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </Billboard>
    </group>
  );
}

/** Caméra : vue plongeante depuis le sud-ouest ; sur grand écran, la carte est décalée à droite du titre. */
function CameraSetup({ mobile }: { mobile: boolean }) {
  const get = useThree((s) => s.get);
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  useEffect(() => {
    const camera = get().camera as THREE.PerspectiveCamera;
    // Grand écran (titre à gauche, lg de Tailwind) : carte décalée à droite. Sinon, carte centrée
    // derrière le titre, un peu plus loin pour tenir en entier.
    const wide = !mobile && width >= 1024;
    // Écran en hauteur (téléphone) : vue depuis le sud-est, la Californie dans la longueur de l'écran.
    if (wide) camera.position.set(-2.8, 8.2, 11);
    else if (width < height) camera.position.set(4.5, 15, 8);
    else camera.position.set(-1.5, 15, 15.5);
    camera.lookAt(0.3, 0, 0.6);
    camera.filmOffset = wide ? -8 : 0;
    camera.updateProjectionMatrix();
  }, [get, mobile, width, height]);
  return null;
}

/**
 * mobile : moins de pixels, pas d'ombres portées. calm : le visiteur a demandé à réduire les
 * animations (réglage du système) — carte posée d'emblée, sans vague, balancement ni éclats.
 */
export default function Hero3DScene({
  mobile,
  calm,
  active,
}: {
  mobile: boolean;
  calm: boolean;
  active: boolean;
}) {
  const [hovered, setHovered] = useState<Hover>(null);
  // Qualité adaptative : si l'ordinateur peine (images par seconde en baisse), on réduit la
  // résolution de rendu pour garder une animation fluide ; on la remonte s'il a de la marge.
  const maxDpr = mobile ? 1.5 : 2;
  const [dpr, setDpr] = useState(mobile ? 1.25 : 1.75);

  return (
    <>
      <Canvas
        onPointerMissed={() => setHovered(null)}
        onPointerLeave={() => setHovered(null)}
        frameloop={calm ? "demand" : active ? "always" : "never"}
        dpr={dpr}
        shadows={!mobile}
        camera={{ position: [-1.6, 9.5, 8.5], fov: 32 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
      >
        <CameraSetup mobile={mobile} />
        <PerformanceMonitor onIncline={() => setDpr(maxDpr)} onDecline={() => setDpr(1)} flipflops={3} onFallback={() => setDpr(1)} />

        {/* Éclairage studio : reflets doux générés sur place (aucun fichier HDR à télécharger). */}
        <Environment resolution={256} frames={1}>
          <Lightformer
            intensity={2.2}
            position={[0, 6, 4]}
            scale={[12, 4, 1]}
            rotation={[-Math.PI / 3, 0, 0]}
          />
          <Lightformer
            intensity={1.2}
            position={[-6, 3, -2]}
            scale={[4, 6, 1]}
            rotation={[0, Math.PI / 2, 0]}
            color="#7aa2f7"
          />
          <Lightformer
            intensity={0.8}
            position={[6, 2, 0]}
            scale={[4, 4, 1]}
            rotation={[0, -Math.PI / 2, 0]}
            color="#c9a24a"
          />
        </Environment>
        <ambientLight intensity={0.45} />
        <directionalLight
          position={[-5, 10, 6]}
          intensity={2}
          castShadow={!mobile}
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-8}
          shadow-camera-right={8}
          shadow-camera-top={8}
          shadow-camera-bottom={-8}
          shadow-bias={-0.0004}
        />

        {/* Glisser pour faire pivoter la carte : elle revient en place toute seule (ressort). */}
        <PresentationControls
          enabled={!calm}
          global={false}
          cursor
          snap
          speed={1.1}
          polar={[-0.12, 0.22]}
          azimuth={[-0.6, 0.6]}
        >
          {/* Bvh : survol des comtés plus rapide (lancer de rayon accéléré). */}
          <Bvh firstHitOnly>
            <CaliforniaMap calm={calm} mobile={mobile} onHover={setHovered} />
          </Bvh>
        </PresentationControls>

        {/* Ombre de contact douce sous la carte, comme posée sur une table. */}
        <ContactShadows
          position={[0, -0.01, 0]}
          scale={26}
          blur={2.4}
          far={3.5}
          opacity={0.7}
          resolution={mobile ? 512 : 1024}
          frames={calm ? 1 : Infinity}
          color="#000610"
        />
      </Canvas>
      {hovered && (
        <div
          className="pointer-events-none absolute z-10 whitespace-nowrap rounded-md border border-clk-gold/40 bg-black/75 px-2.5 py-1 text-xs text-white backdrop-blur-sm"
          style={{ left: hovered.x + 14, top: hovered.y + 14 }}
        >
          Comté de {hovered.name}
        </div>
      )}
    </>
  );
}
