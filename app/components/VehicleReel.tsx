"use client";

import { useEffect, useRef, useState } from "react";
import { SquarePlay } from "lucide-react";

/**
 * Le parc de véhicules CLK, en boucle : seuls les passages du trailer officiel où l'on voit les
 * véhicules sont joués (son coupé, sans commandes), l'un après l'autre. Lecture automatique et
 * continue, sans pause. Lecteur YouTube (API IFrame, domaine youtube-nocookie).
 */

const VIDEO_ID = "XKEGYQnjaKw"; // « CLK | What's Better Than California ? », chaîne officielle CLK
// Passages avec véhicules (secondes), relevés image par image dans la vidéo.
const SEGMENTS = [
  { start: 47, end: 53 }, // SUV et voiture de patrouille LAPD
  { start: 67, end: 79 }, // hélicoptère de police au coucher du soleil
  { start: 99, end: 131 }, // patrouilles gyrophares allumés, SUV de police, engin LAFD, ambulance
  { start: 137, end: 142 }, // SUV noir et SUV rouge
];

type YTPlayer = {
  loadVideoById: (o: { videoId: string; startSeconds: number; endSeconds: number }) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  mute: () => void;
  destroy: () => void;
};
type YTNamespace = {
  Player: new (el: HTMLElement, opts: unknown) => YTPlayer;
  PlayerState: { ENDED: number; PLAYING: number; PAUSED: number };
};
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YTNamespace> | null = null;
function loadYouTubeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!apiPromise) {
    apiPromise = new Promise((resolve) => {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previous?.();
        resolve(window.YT!);
      };
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      document.head.appendChild(script);
    });
  }
  return apiPromise;
}

export default function VehicleReel() {
  const holder = useRef<HTMLDivElement>(null);
  const player = useRef<YTPlayer | null>(null);
  const segment = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    if (!holder.current) return;
    let cancelled = false;
    // Le lecteur YouTube remplace l'élément qu'on lui donne : on lui en crée un, hors de React.
    const container = holder.current;
    const mount = document.createElement("div");
    container.appendChild(mount);
    const first = SEGMENTS[0];

    loadYouTubeApi().then((YT) => {
      if (cancelled) return;
      player.current = new YT.Player(mount, {
        host: "https://www.youtube-nocookie.com",
        videoId: VIDEO_ID,
        width: "100%",
        height: "100%",
        playerVars: {
          autoplay: 1,
          mute: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          rel: 0,
          playsinline: 1,
          iv_load_policy: 3,
          modestbranding: 1,
          start: first.start,
          end: first.end,
        },
        events: {
          onReady: (e: { target: YTPlayer }) => {
            e.target.mute();
            e.target.playVideo();
          },
          onStateChange: (e: { data: number }) => {
            // Jamais de pause : si le lecteur s'arrête (onglet en arrière-plan, clic…), on relance.
            if (e.data === YT.PlayerState.PAUSED) player.current?.playVideo();
            if (e.data === YT.PlayerState.PLAYING) {
              setPlaying(true);
              setSwitching(false);
            }
            // Fin d'un passage : fondu au noir, puis passage suivant (et retour au premier).
            if (e.data === YT.PlayerState.ENDED) {
              setSwitching(true);
              segment.current = (segment.current + 1) % SEGMENTS.length;
              const next = SEGMENTS[segment.current];
              player.current?.loadVideoById({ videoId: VIDEO_ID, startSeconds: next.start, endSeconds: next.end });
            }
          },
        },
      });
    });

    return () => {
      cancelled = true;
      player.current?.destroy();
      player.current = null;
      container.replaceChildren();
    };
  }, []);

  return (
    <div
      className="relative aspect-video overflow-hidden rounded-2xl border border-border bg-black"
    >
      {/* Image d'attente tant que la boucle ne joue pas : image de la vidéo à 75 % (SUV de police, gyrophares). */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`https://i.ytimg.com/vi/${VIDEO_ID}/maxres3.jpg`}
        alt=""
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${playing ? "opacity-0" : "opacity-100"}`}
      />

      {/* Lecteur agrandi et sans pointeur : on ne voit que l'image, pas l'interface YouTube. */}
      <div className="pointer-events-none absolute inset-0 scale-[1.32]">
        <div ref={holder} className="h-full w-full" />
      </div>

      {/* Fondu au noir entre deux passages */}
      <div className={`pointer-events-none absolute inset-0 bg-black transition-opacity duration-300 ${switching ? "opacity-100" : "opacity-0"}`} />

      {/* Habillage */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/30" />
      <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 p-5 sm:p-7">
        <div>
          <p className="font-mono text-xs text-white/70">Extraits du trailer officiel</p>
          <p className="mt-1 font-display text-2xl font-medium uppercase tracking-wide text-white sm:text-3xl">
            Le parc CLK sur la route
          </p>
        </div>
        <a
          href={`https://youtu.be/${VIDEO_ID}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-lg bg-white/90 px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-white"
        >
          <SquarePlay className="h-4 w-4 text-clk-danger" /> Trailer complet
        </a>
      </div>
    </div>
  );
}
