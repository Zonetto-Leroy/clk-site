"use client";

import { useSyncExternalStore } from "react";
import Image from "next/image";

// Cérémonie d'inauguration de la V1.2 : vendredi 8 janvier 2027 à 19 h 45, heure de Paris.
// Le bloc disparaît de l'accueil tout seul le lendemain matin.
const START = Date.parse("2027-01-08T19:45:00+01:00") / 1000;
const END = Date.parse("2027-01-09T06:00:00+01:00") / 1000;

// Petit script posé dans la page : le décompte tourne dès l'affichage, sans attendre que React ait fini de charger
// (les images de l'accueil peuvent le retarder de plusieurs secondes). React l'arrête en prenant le relais.
const EARLY = `(function(){
  var box=document.getElementById("inauguration");if(!box)return;
  var n=box.querySelectorAll("[data-n]"),wait=box.querySelector("[data-wait]"),open=box.querySelector("[data-open]");
  function tick(){
    var now=Math.floor(Date.now()/1000),l=Math.max(0,${START}-now);
    if(now>=${END}){box.hidden=true;return}
    wait.hidden=l===0;open.hidden=l!==0;
    [Math.floor(l/86400),Math.floor(l/3600)%24,Math.floor(l/60)%60,l%60].forEach(function(v,i){n[i].textContent=String(v).padStart(2,"0")});
  }
  tick();window.__inauguration=setInterval(tick,1000);
})()`;

function subscribe(onChange: () => void) {
  clearInterval((window as { __inauguration?: number }).__inauguration);
  const id = setInterval(onChange, 1000);
  return () => clearInterval(id);
}

export default function Inauguration() {
  // null côté serveur et au premier rendu, puis l'heure du visiteur prend le relais.
  const now = useSyncExternalStore<number | null>(
    subscribe,
    () => Math.floor(Date.now() / 1000),
    () => null
  );
  if (now !== null && now >= END) return null;

  const left = now === null ? null : Math.max(0, START - now);
  const parts: [string, number | null][] = [
    ["jours", left === null ? null : Math.floor(left / 86400)],
    ["heures", left === null ? null : Math.floor(left / 3600) % 24],
    ["minutes", left === null ? null : Math.floor(left / 60) % 60],
    ["secondes", left === null ? null : left % 60],
  ];

  return (
    <section
      id="inauguration"
      suppressHydrationWarning
      aria-label="Cérémonie d'inauguration de la V1.2 de CLK"
      className="border-b border-border bg-[#04050b]"
      data-no-reveal
    >
      <div className="mx-auto grid max-w-7xl items-center lg:grid-cols-[1.55fr_1fr]">
        <Image
          src="/ceremonie-v1-2.jpg"
          alt="Cérémonie d'inauguration de la V1.2 de CLK"
          width={2048}
          height={816}
          loading="eager"
          sizes="(min-width: 1280px) 778px, (min-width: 1024px) 61vw, 100vw"
          className="h-auto w-full [mask-image:linear-gradient(90deg,#000_86%,transparent)]"
        />
        <div className="px-5 pb-8 pt-6 lg:px-8 lg:py-6">
          <p data-open hidden={left !== 0} suppressHydrationWarning className="text-lg text-white">
            C&apos;est l&apos;heure : la cérémonie de la V1.2 a commencé. Connecte-toi au serveur !
          </p>
          <div data-wait hidden={left === 0} suppressHydrationWarning>
            <p className="text-base text-white/80">
              Rendez-vous le vendredi 8 janvier 2027 à 19&nbsp;h&nbsp;45, heure de Paris.
            </p>
            <div role="timer" className="mt-5 grid grid-cols-4 gap-2 tabular-nums">
              {parts.map(([label, value]) => (
                <div key={label} className="border-t-[3px] border-clk-action bg-white/[0.05] px-1 py-3 text-center">
                  <span
                    data-n
                    suppressHydrationWarning
                    className="block font-display text-4xl font-medium leading-tight text-white sm:text-5xl"
                  >
                    {value === null ? "--" : String(value).padStart(2, "0")}
                  </span>
                  <span className="mt-1 block text-xs text-white/60 sm:text-sm">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      {now === null && <script dangerouslySetInnerHTML={{ __html: EARLY }} />}
    </section>
  );
}
