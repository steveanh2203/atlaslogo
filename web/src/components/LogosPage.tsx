import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  Check,
  Cloud,
  Code2,
  Coffee,
  Copy,
  Download,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  Layers,
  LayoutGrid,
  List,
  Plane,
  Search,
  ShoppingBag,
  ShoppingBasket,
  Ticket,
  TrainFront,
  Tv,
  Utensils,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { CATEGORY_LABEL, COUNTRY_LABEL, COUNTRY_ORDER, INDUSTRIES, KIND_LABEL, allItems, fetchSvg, fileName, logoSrc, normalize, useCopy, type AssetKind, type UnifiedItem } from "../lib/catalog";
import { data } from "../lib/matcher";
import { Link, navigate, useLocation } from "../lib/route";
import { CountryFlag } from "./CountryFlag";
import { LogoDialog, Segmented } from "./LogoDialog";
import { LogoMark } from "./LogoMark";

const KINDS: Array<["all" | AssetKind, string]> = [
  ["all", "Everything"],
  ["bank", "Banks"],
  ["merchant", "Merchants"],
  ["network", "Networks"],
  ["category", "Icons"],
  ["atlas", "City artwork"],
];
const DEFAULTS: Record<string, string> = { type: "all", country: "all", category: "all", tone: "colour", view: "grid", group: "country" };

const INDUSTRY_ICONS: Record<string, LucideIcon> = {
  finance: Landmark,
  groceries: ShoppingBasket,
  travel: Plane,
  shopping: ShoppingBag,
  software: Code2,
  dining: Utensils,
  transport: TrainFront,
  coffee: Coffee,
  cloud: Cloud,
  streaming: Tv,
  health: HeartPulse,
  utilities: Zap,
  entertainment: Ticket,
  education: GraduationCap,
  housing: Home,
  transfers: ArrowLeftRight,
};

function IndustryIcon({ id, className = "h-4 w-4" }: { id: string; className?: string }) {
  const Icon = INDUSTRY_ICONS[id] ?? Layers;
  return <Icon className={`shrink-0 ${className}`} strokeWidth={1.75} aria-hidden />;
}

const markClass = (it: UnifiedItem, size: "tile" | "row") =>
  it.kind === "bank"
    ? size === "tile"
      ? "h-auto max-h-11 w-4/5"
      : "h-auto max-h-6 w-4/5"
    : it.kind === "category"
      ? size === "tile"
        ? "h-9 w-9"
        : "h-5 w-5"
      : size === "tile"
        ? "h-14 w-14"
        : "h-8 w-8";

export function LogosPage() {
  const loc = useLocation();
  const params = new URLSearchParams(loc.search);
  const q = params.get("q") ?? "";
  const kind = (params.get("type") ?? "all") as "all" | AssetKind;
  const country = params.get("country") ?? "all";
  const category = params.get("category") ?? "all";
  const groupBy = params.get("group") === "industry" ? "industry" : "country";
  const tone = params.get("tone") === "mono" ? "mono" : "colour";
  const view = params.get("view") === "list" ? "list" : "grid";
  const selected = params.get("logo") ? itemOrNull(params.get("logo")!) : null;

  const { copiedKey, copy } = useCopy();
  const inputRef = useRef<HTMLInputElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [barH, setBarH] = useState(112);


  useEffect(() => {
    const prev = document.title;
    document.title = "Logos · AtlasLogo";
    return () => {
      document.title = prev;
    };
  }, []);

  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBarH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || "").toUpperCase();
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(tag)) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const byQuery = useMemo(() => {
    const terms = normalize(q).split(/\s+/).filter(Boolean);
    return allItems.filter((it) => terms.every((t) => it.search.includes(t)));
  }, [q]);
  const fits = (it: UnifiedItem, k: string, c: string, cat: string) =>
    (k === "all" || it.kind === k) && (c === "all" || it.country === c) && (cat === "all" || it.category === cat);
  const results = byQuery.filter((it) => fits(it, kind, country, category));
  const groups: Array<[string, UnifiedItem[]]> =
    groupBy === "industry"
      ? (category === "all" ? INDUSTRIES.map((x) => x.id) : [category])
          .map((catId) => [catId, results.filter((i) => i.category === catId)] as [string, UnifiedItem[]])
          .filter(([, l]) => l.length)
      : country === "all"
        ? COUNTRY_ORDER.map((c) => [c, results.filter((i) => i.country === c)] as [string, UnifiedItem[]]).filter(([, l]) => l.length)
        : [[country, results]];
  const countryCount = (c: string) => byQuery.filter((it) => fits(it, kind, c, category)).length;
  const kindCount = (k: string) => byQuery.filter((it) => fits(it, k, country, category)).length;
  const categoryCount = (cat: string) => byQuery.filter((it) => fits(it, kind, country, cat)).length;
  const countries: Array<[string, string]> = [["all", "All countries"], ...COUNTRY_ORDER.map((c) => [c, COUNTRY_LABEL[c] ?? c] as [string, string])];

  const open = (it: UnifiedItem) => set({ logo: it.key });
  const close = useCallback(() => set({ logo: null }), []);

  return (
    <div className="mx-auto grid min-h-[calc(100svh-56px)] max-w-[1680px] grid-cols-1 lg:grid-cols-[232px_minmax(0,1fr)]">
      {/* Country rail */}
      <aside className="hidden border-r border-line lg:block">
        <div className="sticky top-14 flex h-[calc(100svh-56px)] flex-col overflow-y-auto p-5">
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-mute">Countries</p>
          <nav aria-label="Filter by country" className="mt-3 border-t border-line">
            {countries.map(([c, label]) => {
              const n = countryCount(c);
              const on = country === c;
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={on}
                  disabled={n === 0 && !on}
                  onClick={() => set({ country: c })}
                  className={`group flex w-full items-center gap-2.5 border-b border-line py-2 text-left text-sm transition-colors disabled:opacity-35 ${on ? "text-ink" : "text-ink-2 hover:text-ink"}`}
                >
                  <span className={`h-2 w-2 shrink-0 transition-colors ${on ? "bg-accent" : "bg-transparent group-hover:bg-line-strong"}`} />
                  <CountryFlag code={c} className="h-[15px] w-[22px]" />
                  <span className={`truncate ${on ? "font-bold" : ""}`}>{label}</span>
                  <span className="ml-auto font-mono text-xs tabular-nums text-mute">{n}</span>
                </button>
              );
            })}
          </nav>

          <p className="mt-6 text-xs font-bold uppercase tracking-[0.08em] text-mute">Industries</p>
          <nav aria-label="Filter by industry" className="mt-3 border-t border-line">
            <button
              type="button"
              aria-pressed={category === "all"}
              onClick={() => set({ category: "all" })}
              className={`group flex w-full items-center gap-2.5 border-b border-line py-2 text-left text-sm transition-colors ${category === "all" ? "text-ink" : "text-ink-2 hover:text-ink"}`}
            >
              <span className={`h-2 w-2 shrink-0 transition-colors ${category === "all" ? "bg-accent" : "bg-transparent group-hover:bg-line-strong"}`} />
              <Layers className={`h-4 w-4 shrink-0 transition-colors ${category === "all" ? "text-accent" : "text-mute group-hover:text-ink"}`} strokeWidth={1.75} aria-hidden />
              <span className={`truncate ${category === "all" ? "font-bold" : ""}`}>All industries</span>
              <span className="ml-auto font-mono text-xs tabular-nums text-mute">{categoryCount("all")}</span>
            </button>
            {INDUSTRIES.map((ind) => {
              const n = categoryCount(ind.id);
              const on = category === ind.id;
              return (
                <button
                  key={ind.id}
                  type="button"
                  aria-pressed={on}
                  disabled={n === 0 && !on}
                  onClick={() => set({ category: ind.id })}
                  className={`group flex w-full items-center gap-2.5 border-b border-line py-2 text-left text-sm transition-colors disabled:opacity-35 ${on ? "text-ink" : "text-ink-2 hover:text-ink"}`}
                >
                  <span className={`h-2 w-2 shrink-0 transition-colors ${on ? "bg-accent" : "bg-transparent group-hover:bg-line-strong"}`} />
                  <IndustryIcon id={ind.id} className={`h-4 w-4 transition-colors ${on ? "text-accent" : "text-mute group-hover:text-ink"}`} />
                  <span className={`truncate ${on ? "font-bold" : ""}`}>{ind.name}</span>
                  <span className="ml-auto font-mono text-xs tabular-nums text-mute">{n}</span>
                </button>
              );
            })}
          </nav>

          <div className="mt-6 border-t border-line pt-4 text-sm text-ink-2">
            <p>Missing a country?</p>
            <Link href="/#sponsor" className="mt-1 inline-block font-bold text-ink underline decoration-accent decoration-2 underline-offset-4">
              Vote for the next pack
            </Link>
            <p className="mt-4 font-mono text-[11px] text-mute">
              {allItems.length} assets · v{data.version}
            </p>
          </div>
        </div>
      </aside>

      {/* Results */}
      <main className="min-w-0">
        <div ref={barRef} className="sticky top-14 z-20 border-b border-line bg-paper/95 backdrop-blur">
          <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">Search logos</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
              <input
                ref={inputRef}
                type="search"
                value={q}
                onChange={(e) => set({ q: e.target.value })}
                placeholder={`Search ${allItems.length} logos by name, alias, MCC…`}
                className="h-11 w-full border border-line-strong bg-sheet pl-10 pr-10 text-base outline-none placeholder:text-mute focus:border-ink"
                autoComplete="off"
              />
              <kbd className="absolute right-3 top-1/2 hidden -translate-y-1/2 border border-line px-1.5 font-mono text-xs text-mute sm:block">/</kbd>
            </label>
            <div className="hidden md:flex items-center gap-2">
              <Segmented
                label="Group by"
                value={groupBy}
                onChange={(v) => set({ group: v })}
                options={[
                  ["country", "By country"],
                  ["industry", "By industry"],
                ]}
              />
              <Segmented
                label="Logo tone"
                value={tone}
                onChange={(v) => set({ tone: v })}
                options={[
                  ["colour", "Colour"],
                  ["mono", "Grey"],
                ]}
              />
            </div>
            <div role="group" aria-label="Layout" className="inline-flex border border-line-strong">
              {(
                [
                  ["grid", LayoutGrid, "Grid"],
                  ["list", List, "List"],
                ] as const
              ).map(([v, Icon, label]) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={view === v}
                  aria-label={label}
                  title={label}
                  onClick={() => set({ view: v })}
                  className={`flex h-9 w-9 items-center justify-center transition-colors ${view === v ? "bg-ink text-paper" : "text-ink-2 hover:text-ink"}`}
                >
                  <Icon className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-1 overflow-x-auto px-4 pb-2 sm:px-6">
            {KINDS.map(([k, label]) => {
              const n = kindCount(k);
              const on = kind === k;
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={on}
                  disabled={n === 0 && !on}
                  onClick={() => set({ type: k })}
                  className={`flex shrink-0 items-center gap-2 border-b-2 px-2.5 py-2 text-sm transition-colors disabled:opacity-35 ${
                    on ? "border-accent font-bold text-ink" : "border-transparent text-ink-2 hover:text-ink"
                  }`}
                >
                  {label}
                  <span className="font-mono text-[11px] text-mute">{n}</span>
                </button>
              );
            })}
          </div>
          {/* Countries & Industries as chips on phones and tablets */}
          <div className="flex gap-1.5 overflow-x-auto px-4 pb-2 sm:px-6 lg:hidden">
            {countries.map(([c, label]) => (
              <button
                key={c}
                type="button"
                aria-pressed={country === c}
                onClick={() => set({ country: c })}
                className={`flex shrink-0 items-center gap-1.5 border px-2.5 py-1.5 text-sm ${country === c ? "border-ink bg-ink text-paper" : "border-line-strong text-ink-2"}`}
              >
                <CountryFlag code={c} className="h-3.5 w-5" />
                {label}
                <span className="font-mono text-[11px] opacity-60">{countryCount(c)}</span>
              </button>
            ))}
          </div>
          <div className="flex gap-1.5 overflow-x-auto px-4 pb-3 sm:px-6 lg:hidden">
            <button
              type="button"
              aria-pressed={category === "all"}
              onClick={() => set({ category: "all" })}
              className={`flex shrink-0 items-center gap-1.5 border px-2.5 py-1 text-xs ${category === "all" ? "border-ink bg-ink text-paper" : "border-line-strong text-ink-2"}`}
            >
              All industries
            </button>
            {INDUSTRIES.map((ind) => (
              <button
                key={ind.id}
                type="button"
                aria-pressed={category === ind.id}
                onClick={() => set({ category: ind.id })}
                className={`flex shrink-0 items-center gap-1.5 border px-2.5 py-1 text-xs ${category === ind.id ? "border-ink bg-ink text-paper" : "border-line-strong text-ink-2"}`}
              >
                {ind.name}
                <span className="font-mono text-[11px] opacity-60">{categoryCount(ind.id)}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="px-4 pb-16 pt-5 sm:px-6">
          <p className="mb-5 text-sm text-ink-2">
            <span className="font-bold text-ink">{results.length}</span> {results.length === 1 ? "logo" : "logos"}
            {q && <> for “{q}”</>}
            {country !== "all" && <> in {COUNTRY_LABEL[country] ?? country}</>}
            {category !== "all" && <> · {CATEGORY_LABEL[category] ?? category}</>}
            {(q || country !== "all" || kind !== "all" || category !== "all") && (
              <button type="button" onClick={() => set({ q: null, country: null, type: null, category: null })} className="ml-3 inline-flex items-center gap-1 text-mute hover:text-ink">
                <X className="h-3.5 w-3.5" /> Clear filters
              </button>
            )}
          </p>

          {results.length === 0 ? (
            <div className="border border-dashed border-line-strong px-6 py-20 text-center">
              <p className="text-2xl font-bold">No logos match.</p>
              <p className="mt-2 text-sm text-ink-2">Try another spelling, or open an issue with a link to the official brand file.</p>
            </div>
          ) : (
            groups.map(([gKey, items]) => {
              const heading = groupBy === "industry" ? CATEGORY_LABEL[gKey] ?? gKey : COUNTRY_LABEL[gKey] ?? gKey;
              return (
              <section key={`${groupBy}|${gKey}|${q}|${kind}|${country}|${category}|${view}`} className="mb-10" aria-label={heading}>
                <h2
                  className="z-10 flex items-center gap-3 border-b border-ink bg-paper/95 py-3 text-xl font-bold tracking-tight backdrop-blur lg:sticky"
                  style={{ top: 56 + barH }}
                >
                  {groupBy === "industry" ? (
                    <IndustryIcon id={gKey} className="h-5 w-5 text-accent" />
                  ) : (
                    <CountryFlag code={gKey} className="h-4 w-6" />
                  )}
                  {heading}
                  <span className="font-mono text-xs font-normal text-mute">{items.length}</span>
                </h2>

                {view === "grid" ? (
                  <ul className={`mt-4 grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 ${tone === "mono" ? "ma-mono" : ""}`}>
                    {items.map((it, i) => {
                      const active = selected?.key === it.key;
                      return (
                        <li
                          key={it.key}
                          className={`ma-pop group relative aspect-square overflow-hidden rounded-lg border bg-sheet transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[0_12px_28px_-14px_rgba(0,0,0,0.45)] ${
                            active ? "border-accent ring-1 ring-accent" : "border-line"
                          }`}
                          style={{ animationDelay: `${Math.min(i, 14) * 24}ms` }}
                        >
                          <button
                            type="button"
                            aria-pressed={active}
                            onClick={() => open(it)}
                            className="flex h-full w-full flex-col p-3 text-left"
                          >
                            <span className="flex min-h-0 w-full flex-1 items-center justify-center rounded-md border border-line bg-plate p-4 transition-transform duration-300 group-hover:scale-[1.02]">
                              <LogoMark item={it} className={markClass(it, "tile")} tint={tone === "mono" ? "#0b0b0b" : undefined} />
                            </span>
                            <span className="mt-2.5 truncate text-sm font-bold text-ink">{it.name}</span>
                            <span className="mt-0.5 flex items-center justify-between gap-2 font-mono text-[11px] text-mute">
                              <span className="truncate">{it.category ? CATEGORY_LABEL[it.category] ?? it.category : it.id}</span>
                              <span className="shrink-0">{KIND_LABEL[it.kind]}</span>
                            </span>
                          </button>
                          <div className="absolute right-4 top-4 flex gap-1 opacity-100 transition-opacity focus-within:opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                            <a
                              href={logoSrc(it.logoFile)}
                              download={fileName(it.logoFile)}
                              title={`Download ${it.name} SVG`}
                              aria-label={`Download ${it.name} SVG`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-black/10 bg-white/95 text-black shadow-xs hover:border-black"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </a>
                            <button
                              type="button"
                              title={`Copy ${it.name} SVG`}
                              aria-label={`Copy ${it.name} SVG`}
                              onClick={() => fetchSvg(it.logoFile).then((svg) => copy(svg, it.key), () => undefined)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-black/10 bg-white/95 text-black shadow-xs hover:border-black"
                            >
                              {copiedKey === it.key ? <Check className="h-3.5 w-3.5 text-accent" /> : <Copy className="h-3.5 w-3.5" />}
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <ul className={`mt-2 ${tone === "mono" ? "ma-mono" : ""}`}>
                    {items.map((it) => {
                      const active = selected?.key === it.key;
                      return (
                        <li key={it.key}>
                          <button
                            type="button"
                            aria-pressed={active}
                            onClick={() => open(it)}
                            className={`grid w-full grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-4 border-b border-line px-2 py-2 text-left transition-colors hover:bg-sheet md:grid-cols-[72px_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto] ${
                              active ? "bg-sheet" : ""
                            }`}
                          >
                            <span className={`flex h-11 items-center justify-center rounded-lg border border-line bg-plate ${active ? "outline outline-2 outline-offset-2 outline-accent" : ""}`}>
                              <LogoMark item={it} className={markClass(it, "row")} tint={tone === "mono" ? "#0b0b0b" : undefined} />
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-bold">{it.name}</span>
                              <span className="block truncate font-mono text-[11px] text-mute">{it.id}</span>
                            </span>
                            <span className="hidden text-sm text-ink-2 md:block">{it.category ? CATEGORY_LABEL[it.category] ?? KIND_LABEL[it.kind] : KIND_LABEL[it.kind]}</span>
                            <span className="hidden truncate font-mono text-xs text-mute md:block">{it.mccs.length ? `MCC ${it.mccs.join(" ")}` : "—"}</span>
                            <span className="flex items-center gap-2 font-mono text-xs text-ink-2">
                              <span className="h-3 w-3 border border-line" style={{ backgroundColor: it.primaryColor }} />
                              <span className="hidden sm:inline">{it.primaryColor}</span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
              );
            })
          )}
          <p className="text-xs text-mute">Bank, network and merchant marks belong to their owners; use them to identify the brand. Icons and city artwork are MIT.</p>
        </div>
      </main>

      {selected && <LogoDialog item={selected} onClose={close} />}
    </div>
  );
}

/** Filters live in the URL, so any view can be shared as a link. Reads the live URL, so it is safe to call from any closure. */
function set(patch: Record<string, string | null>) {
  const p = new URLSearchParams(window.location.search);
  for (const [k, v] of Object.entries(patch)) {
    if (!v || v === DEFAULTS[k]) p.delete(k);
    else p.set(k, v);
  }
  const s = p.toString();
  navigate(`/logos${s ? `?${s}` : ""}`, true);
}

function itemOrNull(key: string): UnifiedItem | null {
  return allItems.find((i) => i.key === key) ?? null;
}
