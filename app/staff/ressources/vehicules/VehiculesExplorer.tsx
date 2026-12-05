"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { AlertTriangle, ArrowDown, ArrowUp, ChevronDown, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import type { GarageIntrouvable, Vehicule, VehiculePhoto, VehiculesData } from "@/lib/ressources/vehicules";

const PAGE_SIZE = 50;
const IMAGE_URL = (dossier: "images" | "photos", fichier: string) =>
  `/api/staff/ressources/vehicules/${dossier}/${encodeURIComponent(fichier)}`;

type Tab = "ajouts" | "gta";
type SortKey = "modele" | "nom" | "marque" | "type" | "service" | "garages" | "pack" | "remplacement";
type Column = { key: SortKey; label: string; className?: string };

const COLUMNS: Record<Tab, Column[]> = {
  ajouts: [
    { key: "modele", label: "Modèle" },
    { key: "nom", label: "Nom" },
    { key: "marque", label: "Marque" },
    { key: "type", label: "Type" },
    { key: "service", label: "Service" },
    { key: "garages", label: "Garage" },
    { key: "pack", label: "Pack" },
  ],
  gta: [
    { key: "modele", label: "Modèle" },
    { key: "remplacement", label: "Remplacement" },
    { key: "pack", label: "Pack" },
  ],
};

// Couleur de repère par service (pastilles et compteurs).
const SERVICE_TONES: Record<string, string> = {
  Civil: "border-white/15 bg-white/[0.06] text-foreground",
  LAPD: "border-[#4f7cf0]/40 bg-[#4f7cf0]/15 text-[#9db8ff]",
  LASD: "border-[#2fb38a]/40 bg-[#2fb38a]/15 text-[#7fdcbd]",
  CHP: "border-clk-gold/40 bg-clk-gold/15 text-clk-gold",
  Pompiers: "border-clk-danger/40 bg-clk-danger/15 text-[#ff8f93]",
  AMR: "border-[#e86fa8]/40 bg-[#e86fa8]/15 text-[#f5a9cd]",
  DOT: "border-[#f0a020]/40 bg-[#f0a020]/15 text-[#ffc56b]",
  FBI: "border-[#8b96b0]/40 bg-[#8b96b0]/15 text-[#c3cbdc]",
  "Urgence (autre)": "border-[#a07cf0]/40 bg-[#a07cf0]/15 text-[#c9b3ff]",
};
const toneOf = (service: string) => SERVICE_TONES[service] ?? "border-white/15 bg-white/[0.06] text-foreground-muted";

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/** « 2026-12-05 » -> « 05/12/2026 ». */
function frenchDate(iso: string) {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

const splitGarages = (garages: string) =>
  garages
    .split("|")
    .map((g) => g.trim())
    .filter(Boolean);

const uniqueSorted = (values: string[]) =>
  [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr", { numeric: true }));

function CopyModel({ modele, compact = false }: { modele: string; compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = async (event: React.MouseEvent) => {
    event.stopPropagation(); // ne pas ouvrir le détail de la ligne
    try {
      await navigator.clipboard.writeText(modele);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // presse-papiers refusé par le navigateur : rien à faire
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
        copied ? "border-clk-success/50 bg-clk-success/15 text-clk-success" : "border-white/10 bg-white/[0.04] text-foreground-muted hover:text-foreground"
      } ${compact ? "" : "ml-2"}`}
      aria-label={`Copier le modèle ${modele}`}
    >
      {copied ? "Copié" : "Copier"}
    </button>
  );
}

function ServiceChip({ service }: { service: string }) {
  if (!service) return <span className="text-foreground-muted">—</span>;
  return <span className={`inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold ${toneOf(service)}`}>{service}</span>;
}

function GarageCell({ garages }: { garages: string }) {
  const list = splitGarages(garages);
  if (!list.length) return <span className="text-foreground-muted">—</span>;
  return (
    <span title={list.join("\n")}>
      {list[0]}
      {list.length > 1 && <span className="ml-1 text-foreground-muted">+{list.length - 1}</span>}
    </span>
  );
}

function cellValue(v: Vehicule, key: SortKey) {
  if (key === "garages") return splitGarages(v.garages).join(" | ");
  return (v[key] as string | undefined) ?? "";
}

/** Panneau de détail : tous les champs du véhicule, capture en jeu et photo réelle s'il y en a. */
function DetailPanel({
  vehicule,
  hasImage,
  photo,
  onClose,
}: {
  vehicule: Vehicule;
  hasImage: boolean;
  photo?: VehiculePhoto;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const rows: [string, React.ReactNode][] = [
    ["Nom", vehicule.nom],
    ["Marque", vehicule.marque],
    ["Type", vehicule.type],
    ["Classe", vehicule.classe],
    ["Service", vehicule.service ? <ServiceChip key="s" service={vehicule.service} /> : ""],
    ...(vehicule.remplacement !== undefined ? ([["Remplacement", vehicule.remplacement]] as [string, React.ReactNode][]) : []),
    [
      "Garages",
      splitGarages(vehicule.garages).length ? (
        <ul key="g" className="space-y-1">
          {splitGarages(vehicule.garages).map((g) => (
            <li key={g}>{g}</li>
          ))}
        </ul>
      ) : (
        ""
      ),
    ],
    ["Pack", vehicule.pack],
    ["Dossier", vehicule.dossier ? <code key="d" className="break-all font-mono text-xs">{vehicule.dossier}</code> : ""],
    ["Notes", vehicule.notes],
  ];

  return (
    <div className="fixed inset-0 z-[70] flex justify-end" onClick={onClose} data-lenis-prevent>
      <div className="clk-overlay-in absolute inset-0 bg-black/55 backdrop-blur-[2px]" />
      <aside
        onClick={(e) => e.stopPropagation()}
        className="clk-drawer-right relative h-full w-full max-w-md overflow-y-auto border-l border-white/[0.06] bg-background/95 p-6 shadow-2xl backdrop-blur-xl"
        aria-label={`Détail du véhicule ${vehicule.modele}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center">
              <code className="break-all font-mono text-lg font-semibold text-clk-accent">{vehicule.modele}</code>
              <CopyModel modele={vehicule.modele} />
            </div>
            {vehicule.nom && vehicule.nom !== vehicule.modele && <p className="mt-1 font-display text-xl uppercase tracking-wide">{vehicule.nom}</p>}
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-foreground-muted hover:bg-white/[0.06] hover:text-foreground" aria-label="Fermer">
            <X className="h-5 w-5" />
          </button>
        </div>

        {hasImage && (
          <figure className="mt-5 overflow-hidden rounded-xl border border-border bg-black/30">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={IMAGE_URL("images", vehicule.image)} alt="" className="w-full object-contain" />
            <figcaption className="px-3 py-1.5 text-[11px] uppercase tracking-wider text-foreground-muted">En jeu</figcaption>
          </figure>
        )}

        {photo && (
          <figure className="mt-4 overflow-hidden rounded-xl border border-border bg-black/30">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={IMAGE_URL("photos", photo.fichier)} alt="" className="w-full object-cover" />
            <figcaption className="px-3 py-1.5 text-[11px] text-foreground-muted">
              <span className="uppercase tracking-wider">Photo réelle</span> ·{" "}
              <a href={photo.source} target="_blank" rel="noreferrer" className="underline decoration-white/20 underline-offset-2 hover:text-foreground">
                {photo.auteur || "Wikimedia Commons"}
              </a>
              {photo.licence && ` · ${photo.licence}`}
            </figcaption>
          </figure>
        )}

        <dl className="mt-6 divide-y divide-white/[0.06] text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="grid grid-cols-[7rem_1fr] gap-3 py-2.5">
              <dt className="text-foreground-muted">{label}</dt>
              <dd className="min-w-0 break-words">{value === "" || value == null ? <span className="text-foreground-muted">—</span> : value}</dd>
            </div>
          ))}
        </dl>
      </aside>
    </div>
  );
}

function Select({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <label htmlFor={id} className="flex min-w-0 flex-col gap-1 text-[11px] font-semibold uppercase tracking-wider text-foreground-muted">
      {label}
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`rounded-lg border bg-background-elevated px-2.5 py-2 text-sm normal-case tracking-normal outline-none focus:border-clk-accent/60 ${
          value ? "border-clk-gold/50 text-foreground" : "border-border text-foreground"
        }`}
      >
        <option value="">Tous</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function VehiculesExplorer({
  data,
  images,
  photos,
}: {
  data: VehiculesData;
  images: string[];
  photos: Record<string, VehiculePhoto>;
}) {
  const params = useSearchParams();
  const pathname = usePathname();

  // État initial repris de l'URL (lien partagé déjà filtré).
  const [tab, setTab] = useState<Tab>(params.get("onglet") === "gta" ? "gta" : "ajouts");
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [service, setService] = useState(params.get("service") ?? "");
  const [type, setType] = useState(params.get("type") ?? "");
  const [pack, setPack] = useState(params.get("pack") ?? "");
  const [garage, setGarage] = useState(params.get("garage") ?? "");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>(() => {
    const [key, dir] = (params.get("tri") ?? "").split(":");
    const valid = [...COLUMNS.ajouts, ...COLUMNS.gta].some((c) => c.key === key);
    return valid ? { key: key as SortKey, dir: dir === "desc" ? -1 : 1 } : { key: "modele", dir: 1 };
  });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Vehicule | null>(null);

  // Filtres -> URL, sans recharger la page (history.replaceState est suivi par Next).
  useEffect(() => {
    const next = new URLSearchParams();
    if (tab === "gta") next.set("onglet", "gta");
    if (query.trim()) next.set("q", query.trim());
    if (service) next.set("service", service);
    if (type) next.set("type", type);
    if (pack) next.set("pack", pack);
    if (garage) next.set("garage", garage);
    if (sort.key !== "modele" || sort.dir !== 1) next.set("tri", `${sort.key}:${sort.dir === 1 ? "asc" : "desc"}`);
    const qs = next.toString();
    window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
  }, [tab, query, service, type, pack, garage, sort, pathname]);

  const imageSet = useMemo(() => new Set(images), [images]);
  const source = tab === "ajouts" ? data.ajouts : data.gta_remplaces;

  // Compteurs par service (sur tous les ajouts), dans l'ordre du plus grand au plus petit.
  const serviceCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const v of data.ajouts) if (v.service) counts.set(v.service, (counts.get(v.service) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [data.ajouts]);

  const options = useMemo(
    () => ({
      service: uniqueSorted(source.map((v) => v.service)),
      type: uniqueSorted(source.map((v) => v.type)),
      pack: uniqueSorted(source.map((v) => v.pack)),
    }),
    [source]
  );

  const filtered = useMemo(() => {
    const q = fold(query.trim());
    const list = source.filter(
      (v) =>
        (!q || fold(`${v.modele} ${v.nom} ${v.marque}`).includes(q)) &&
        (!service || v.service === service) &&
        (!type || v.type === type) &&
        (!pack || v.pack === pack) &&
        (!garage || (garage === "oui" ? splitGarages(v.garages).length > 0 : splitGarages(v.garages).length === 0))
    );
    const key = COLUMNS[tab].some((c) => c.key === sort.key) ? sort.key : "modele";
    return list.sort((a, b) => {
      const va = cellValue(a, key);
      const vb = cellValue(b, key);
      // Valeurs vides toujours en fin de liste.
      if (!va && vb) return 1;
      if (va && !vb) return -1;
      return va.localeCompare(vb, "fr", { numeric: true, sensitivity: "base" }) * sort.dir;
    });
  }, [source, query, service, type, pack, garage, sort, tab]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  // Tout changement de recherche, de filtre, de tri ou d'onglet repart de la première page.
  useEffect(() => {
    const timer = setTimeout(() => setPage(1), 0);
    return () => clearTimeout(timer);
  }, [query, service, type, pack, garage, sort, tab]);

  const toggleSort = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: 1 }));

  const resetFilters = () => {
    setQuery("");
    setService("");
    setType("");
    setPack("");
    setGarage("");
  };
  const hasFilters = Boolean(query || service || type || pack || garage);

  const toFix = useMemo(
    () => ({
      garages: data.garages_modeles_introuvables,
      notes: [...data.ajouts, ...data.gta_remplaces].filter((v) => v.notes.trim()),
    }),
    [data]
  );

  const closeDetail = useCallback(() => setSelected(null), []);
  const columns = COLUMNS[tab];

  return (
    <div>
      {/* En-tête */}
      <header className="mb-8">
        <span className="inline-flex items-center rounded-full border border-clk-accent/40 bg-clk-accent/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-clk-accent">
          Ressources
        </span>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <h1 className="font-display text-4xl font-bold uppercase tracking-wide sm:text-5xl">
            <span className="clk-title">Véhicules</span>
          </h1>
          <p className="text-sm text-foreground-muted">
            Mis à jour le <span className="font-semibold text-foreground">{frenchDate(data.genere_le)}</span> ·{" "}
            <span className="font-semibold text-foreground tabular-nums">{data.total_ajouts}</span> véhicules ajoutés ·{" "}
            <span className="font-semibold text-foreground tabular-nums">{data.total_gta_remplaces}</span> GTA remplacés
          </p>
        </div>
        <div className="clk-title-rule mt-4" />

        <div className="mt-5 flex flex-wrap gap-2">
          {serviceCounts.map(([name, count]) => {
            const active = tab === "ajouts" && service === name;
            return (
              <button
                key={name}
                type="button"
                onClick={() => {
                  setTab("ajouts");
                  setService(active ? "" : name);
                }}
                aria-pressed={active}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${toneOf(name)} ${
                  active ? "ring-2 ring-clk-gold/60 ring-offset-2 ring-offset-background" : "hover:brightness-125"
                }`}
              >
                {name}
                <span className="tabular-nums opacity-80">{count}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Onglets */}
      <div className="mb-4 flex gap-1 border-b border-border">
        {(
          [
            ["ajouts", "Ajouts", data.ajouts.length],
            ["gta", "GTA remplacés", data.gta_remplaces.length],
          ] as const
        ).map(([id, label, count]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold ${
              tab === id ? "border-clk-gold text-foreground" : "border-transparent text-foreground-muted hover:text-foreground"
            }`}
          >
            {label} <span className="ml-1 tabular-nums text-foreground-muted">{count}</span>
          </button>
        ))}
      </div>

      {/* Barre d'outils */}
      <div className="mb-4 grid gap-3 rounded-2xl border border-border bg-background-elevated p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
        <label htmlFor="vehicules-recherche" className="flex min-w-0 flex-col gap-1 text-[11px] font-semibold uppercase tracking-wider text-foreground-muted sm:col-span-2 lg:col-span-1">
          Recherche
          <span className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
            <input
              id="vehicules-recherche"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Modèle, nom ou marque"
              className="w-full rounded-lg border border-border bg-background px-9 py-2 text-sm normal-case tracking-normal text-foreground outline-none placeholder:text-foreground-muted focus:border-clk-accent/60"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 hover:text-foreground" aria-label="Effacer la recherche">
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </span>
        </label>
        <Select id="vehicules-service" label="Service" value={service} onChange={setService} options={options.service.map((v) => ({ value: v, label: v }))} />
        <Select id="vehicules-type" label="Type" value={type} onChange={setType} options={options.type.map((v) => ({ value: v, label: v }))} />
        <Select id="vehicules-pack" label="Pack" value={pack} onChange={setPack} options={options.pack.map((v) => ({ value: v, label: v }))} />
        <Select
          id="vehicules-garage"
          label="Rangé dans un garage"
          value={garage}
          onChange={setGarage}
          options={[
            { value: "oui", label: "Oui" },
            { value: "non", label: "Non" },
          ]}
        />
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-foreground-muted">
        <span>
          <span className="font-semibold text-foreground tabular-nums">{filtered.length}</span> résultat{filtered.length > 1 ? "s" : ""}
        </span>
        {hasFilters && (
          <button type="button" onClick={resetFilters} className="text-clk-accent hover:underline">
            Effacer les filtres
          </button>
        )}
      </div>

      {/* Tableau (écrans larges) */}
      <div className="hidden overflow-x-auto rounded-2xl border border-border bg-background-elevated md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-[11px] uppercase tracking-wider text-foreground-muted">
            <tr>
              {columns.map((col) => {
                const active = sort.key === col.key;
                return (
                  <th key={col.key} scope="col" className="whitespace-nowrap px-4 py-3 font-semibold" aria-sort={active ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
                    <button type="button" onClick={() => toggleSort(col.key)} className={`inline-flex items-center gap-1 hover:text-foreground ${active ? "text-clk-gold" : ""}`}>
                      {col.label}
                      {active && (sort.dir === 1 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {visible.map((v) => (
              <tr
                key={`${v.modele}-${v.pack}`}
                onClick={() => setSelected(v)}
                className="cursor-pointer hover:bg-white/[0.04]"
                tabIndex={0}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setSelected(v))}
              >
                {columns.map((col) => (
                  <td key={col.key} className="px-4 py-2.5 align-middle">
                    {col.key === "modele" ? (
                      <span className="flex items-center">
                        <code className="font-mono text-[13px] font-semibold text-clk-accent">{v.modele}</code>
                        <CopyModel modele={v.modele} />
                      </span>
                    ) : col.key === "service" ? (
                      <ServiceChip service={v.service} />
                    ) : col.key === "garages" ? (
                      <GarageCell garages={v.garages} />
                    ) : (
                      cellValue(v, col.key) || <span className="text-foreground-muted">—</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {visible.length === 0 && <p className="px-4 py-10 text-center text-sm text-foreground-muted">Aucun véhicule ne correspond.</p>}
      </div>

      {/* Cartes (téléphone) */}
      <div className="grid gap-2.5 md:hidden">
        {visible.map((v) => (
          // Bloc cliquable (et non <button>) : il contient lui-même le bouton « Copier ».
          <div
            key={`${v.modele}-${v.pack}`}
            role="button"
            tabIndex={0}
            onClick={() => setSelected(v)}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setSelected(v))}
            className="cursor-pointer rounded-xl border border-border bg-background-elevated p-3.5 text-left focus-visible:outline-2 focus-visible:outline-clk-accent"
          >
            <span className="flex items-center justify-between gap-2">
              <code className="min-w-0 break-all font-mono text-sm font-semibold text-clk-accent">{v.modele}</code>
              <CopyModel modele={v.modele} compact />
            </span>
            {tab === "ajouts" ? (
              <>
                <span className="mt-1 block text-sm">{v.nom}</span>
                <span className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-foreground-muted">
                  <ServiceChip service={v.service} />
                  {[v.marque, v.type, v.pack].filter(Boolean).join(" · ")}
                </span>
                {splitGarages(v.garages).length > 0 && (
                  <span className="mt-1.5 block text-xs text-foreground-muted">
                    <GarageCell garages={v.garages} />
                  </span>
                )}
              </>
            ) : (
              <span className="mt-1 block text-xs text-foreground-muted">{[v.remplacement, v.pack].filter(Boolean).join(" · ")}</span>
            )}
          </div>
        ))}
        {visible.length === 0 && <p className="py-10 text-center text-sm text-foreground-muted">Aucun véhicule ne correspond.</p>}
      </div>

      {/* Pagination */}
      {pages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3 text-sm">
          <button
            type="button"
            onClick={() => setPage(current - 1)}
            disabled={current === 1}
            className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 hover:border-clk-accent/50 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" /> Précédent
          </button>
          <span className="tabular-nums text-foreground-muted">
            Page <span className="font-semibold text-foreground">{current}</span> / {pages}
          </span>
          <button
            type="button"
            onClick={() => setPage(current + 1)}
            disabled={current === pages}
            className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 hover:border-clk-accent/50 disabled:opacity-40"
          >
            Suivant <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* À corriger */}
      {(toFix.garages.length > 0 || toFix.notes.length > 0) && (
        <details className="group mt-10 rounded-2xl border border-clk-danger/30 bg-background-elevated">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-semibold">
            <AlertTriangle className="h-4 w-4 text-clk-danger" />
            À corriger
            <span className="rounded-full bg-clk-danger/15 px-2 py-0.5 text-xs tabular-nums text-clk-danger">
              {toFix.garages.length + toFix.notes.length}
            </span>
            <ChevronDown className="ml-auto h-4 w-4 text-foreground-muted transition-transform group-open:rotate-180" />
          </summary>
          <div className="space-y-6 border-t border-border px-5 py-4 text-sm">
            {toFix.garages.length > 0 && (
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-foreground-muted">Modèles de garage introuvables</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="text-[11px] uppercase tracking-wider text-foreground-muted">
                      <tr>
                        <th className="py-1.5 pr-4 font-semibold">Garage</th>
                        <th className="py-1.5 pr-4 font-semibold">Section</th>
                        <th className="py-1.5 pr-4 font-semibold">Nom</th>
                        <th className="py-1.5 font-semibold">Modèle</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05]">
                      {toFix.garages.map((g: GarageIntrouvable) => (
                        <tr key={`${g.garage}-${g.section}-${g.modele}`}>
                          <td className="py-1.5 pr-4">{g.garage}</td>
                          <td className="py-1.5 pr-4">{g.section}</td>
                          <td className="py-1.5 pr-4">{g.nom}</td>
                          <td className="py-1.5">
                            <code className="font-mono text-[13px] text-clk-accent">{g.modele}</code>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            {toFix.notes.length > 0 && (
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-foreground-muted">Véhicules avec une note</h3>
                <ul className="divide-y divide-white/[0.05]">
                  {toFix.notes.map((v) => (
                    <li key={`${v.modele}-${v.pack}`}>
                      <button type="button" onClick={() => setSelected(v)} className="flex w-full flex-wrap items-baseline gap-x-3 gap-y-1 py-2 text-left hover:text-foreground">
                        <code className="font-mono text-[13px] font-semibold text-clk-accent">{v.modele}</code>
                        <span className="text-foreground-muted">{v.notes}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </details>
      )}

      {selected && (
        <DetailPanel
          vehicule={selected}
          hasImage={Boolean(selected.image) && imageSet.has(selected.image)}
          photo={photos[selected.modele]}
          onClose={closeDetail}
        />
      )}
    </div>
  );
}
