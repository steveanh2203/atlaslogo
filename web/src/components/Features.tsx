// Landing feature sections from concept E: library, category icons, open source, FAQ and closing CTA.
import { useEffect, useState } from "react";
import { ArrowRight, Plus } from "lucide-react";
import { data } from "../lib/matcher";
import { COUNTRY_LABEL, KIND_LABEL, allItems, itemByKey, type UnifiedItem } from "../lib/catalog";
import { prefersReducedMotion, useInView } from "../lib/motion";
import { Link } from "../lib/route";
import { LogoMark } from "./LogoMark";
import { MARKS } from "./Hero";

const LIBRARY_POINTS = [
  "Search by name, statement alias or MCC",
  "Filter by country, industry and colour",
  "Preview on white, paper, ink or transparent",
  "SVG, PNG from 256 to 2048px, or copy SVG straight into Figma",
  "Brand HEX and RGB for every mark",
];

export function LibraryShowcase({ onOpen }: { onOpen: (it: UnifiedItem) => void }) {
  const demo = itemByKey.get("merchant:starbucks") ?? MARKS[0];
  return (
    <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
      <ul className="flex flex-col gap-3.5 text-base text-ink-2 lg:col-span-5">
        {LIBRARY_POINTS.map((p) => (
          <li key={p} className="flex gap-3">
            <span className="text-accent">→</span>
            {p}
          </li>
        ))}
        <li className="mt-4">
          <Link href="/logos" className="inline-flex items-center gap-2 border-b-2 border-accent pb-1 font-bold text-ink">
            Open the library <ArrowRight className="h-4 w-4" />
          </Link>
        </li>
      </ul>
      <div className="overflow-hidden rounded-xl border border-line bg-sheet lg:col-span-7">
        <p className="flex flex-wrap gap-2 border-b border-line px-5 py-3.5 font-mono text-[11px] text-mute">
          {KIND_LABEL[demo.kind]} <span>›</span> {COUNTRY_LABEL[demo.country] ?? demo.country} <span>›</span> <span className="text-ink-2">logos/{demo.logoFile}</span>
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div className="border-b border-line p-5 sm:border-b-0 sm:border-r">
            <div className="ma-bgcycle flex h-56 items-center justify-center rounded-lg border border-line bg-white">
              <span className="flex h-[120px] w-[200px] items-center justify-center rounded-lg">
                <LogoMark item={demo} className="h-[62%] w-[62%] object-contain" />
              </span>
            </div>
            <p className="mt-3 font-mono text-[11px] text-mute">White · Paper · Ink · Transparent</p>
          </div>
          <div className="flex flex-col p-5">
            <p className="font-display text-3xl font-bold tracking-tight">{demo.name}</p>
            <p className="font-mono text-[11px] text-mute">
              id: {demo.id} · {demo.country}
            </p>
            <p className="mt-5 flex flex-wrap gap-1.5 font-mono text-[11px] text-ink-2">
              {["SVG", "PNG 2048", "Copy SVG", "Mono"].map((t) => (
                <span key={t} className="rounded-md border border-line px-2 py-1">
                  {t}
                </span>
              ))}
            </p>
            <p className="mt-4 flex items-center gap-2.5 font-mono text-xs">
              <span className="h-7 w-7 rounded-md" style={{ background: demo.primaryColor }} />
              {demo.primaryColor.toUpperCase()}
            </p>
            <button
              type="button"
              onClick={() => onOpen(demo)}
              className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-ink px-4 text-sm font-bold text-paper transition-colors hover:bg-accent hover:text-white sm:mt-auto"
            >
              Try the download panel <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const ICONS = data.categories.map((c) => itemByKey.get(`category:${c.id}`)).filter((x): x is UnifiedItem => !!x);
// Demo codes that each belong to exactly one category.
const DEMO = ["5462", "5411", "4111", "5815", "6011", "5912"];
// Same rule as getCategoryByMcc in src/core.js: the first category listing the code wins.
const byMcc = (code: string) => ICONS.find((c) => c.mccs.includes(code));

/** MCC keypad: type a merchant category code and its icon key lights up. Demos itself until the visitor types. */
export function CategoryGrid({ onOpen }: { onOpen: (it: UnifiedItem) => void }) {
  const [ref, inView] = useInView<HTMLDivElement>(0.15);
  const [code, setCode] = useState("");
  const [typed, setTyped] = useState(false);

  useEffect(() => {
    if (!inView || typed) return;
    if (prefersReducedMotion()) {
      setCode(DEMO[0]);
      return;
    }
    // 20 ticks per code: four keystrokes, then hold.
    let t = 0;
    const id = window.setInterval(() => {
      const next = DEMO[Math.floor(t / 20) % DEMO.length];
      setCode(next.slice(0, Math.min(4, (t % 20) + 1)));
      t++;
    }, 160);
    return () => window.clearInterval(id);
  }, [inView, typed]);

  const hit = code.length === 4 ? byMcc(code) : undefined;

  return (
    <div ref={ref} className={`grid grid-cols-1 gap-6 lg:grid-cols-12 ${inView ? "in" : ""}`}>
      <div className="ma-reveal flex flex-col rounded-xl border border-line-strong bg-well p-6 lg:col-span-5">
        <label htmlFor="mcc" className="flex justify-between font-mono text-[11px] text-mute">
          <span>MCC</span>
          <span>type any 4 digits</span>
        </label>
        <input
          id="mcc"
          value={code}
          onChange={(e) => {
            setTyped(true);
            setCode(e.target.value.replace(/\D/g, "").slice(0, 4));
          }}
          inputMode="numeric"
          autoComplete="off"
          placeholder="0000"
          className="mt-2 w-full bg-transparent font-mono text-[clamp(56px,7vw,84px)] leading-none tracking-[0.06em] text-ink caret-accent outline-none placeholder:text-line-strong"
        />
        <div className="mt-6 flex min-h-16 items-center gap-4 border-t border-line pt-6" aria-live="polite">
          {hit ? (
            <>
              <span
                key={code}
                className="ma-pop flex h-14 w-14 shrink-0 items-center justify-center rounded-xl"
                style={{ background: `color-mix(in srgb, ${hit.primaryColor} 22%, transparent)` }}
              >
                <LogoMark item={hit} tint={`color-mix(in srgb, ${hit.primaryColor} 75%, var(--color-ink))`} className="h-7 w-7" />
              </span>
              <span className="min-w-0">
                <span className="block truncate font-display text-2xl font-bold">{hit.name}</span>
                <span className="font-mono text-xs text-mute">→ "{hit.id}"</span>
              </span>
            </>
          ) : (
            <span className="text-sm text-ink-2">{code.length === 4 ? `MCC ${code} isn't mapped to a category yet.` : "Waiting for four digits…"}</span>
          )}
        </div>
        <p className="mt-auto pt-6 font-mono text-xs leading-relaxed text-ink-2">
          <span className="text-accent">import</span> {"{ getCategoryByMcc }"} <span className="text-accent">from</span> "atlaslogo"
          <br />
          getCategoryByMcc("{code || "0000"}")?.id <span className="text-mute">// {hit ? `"${hit.id}"` : "undefined"}</span>
        </p>
      </div>

      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:col-span-7">
        {ICONS.map((it, i) => {
          const lit = hit?.id === it.id;
          return (
            <li key={it.key} className="ma-reveal" style={{ ["--d" as string]: `${(i % 8) * 40}ms` }}>
              <button
                type="button"
                onClick={() => onOpen(it)}
                className={`group flex h-full min-h-32 w-full flex-col rounded-lg border bg-sheet p-4 text-left transition-[border-color,box-shadow] duration-300 ${
                  lit ? "border-transparent" : "border-line hover:border-line-strong"
                }`}
                style={{ ["--c" as string]: it.primaryColor, boxShadow: lit ? `0 0 0 1px ${it.primaryColor}, 0 18px 40px -18px ${it.primaryColor}` : undefined }}
              >
                {/* Neutral chip at rest; the category's own colour fills it on hover or when its code is typed. */}
                <span
                  key={lit ? code : "rest"}
                  className={`flex h-11 w-11 items-center justify-center rounded-[10px] border transition-colors duration-300 group-hover:border-transparent group-hover:bg-[color-mix(in_srgb,var(--c)_18%,transparent)] group-hover:text-[color-mix(in_srgb,var(--c)_70%,var(--color-ink))] ${
                    lit
                      ? "ma-press border-transparent bg-[color-mix(in_srgb,var(--c)_18%,transparent)] text-[color-mix(in_srgb,var(--c)_70%,var(--color-ink))]"
                      : "border-line bg-sheet text-ink"
                  }`}
                >
                  <LogoMark item={it} tint="currentColor" className="h-6 w-6" />
                </span>
                <span className="mt-auto pt-5 text-sm font-bold leading-snug">{it.name}</span>
                <span className="mt-1 font-mono text-[10px] text-mute">MCC {it.mccs.slice(0, 2).join(" · ")}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const PILLARS = [
  ["MIT", "Code, matcher, category icons and city artwork are free forever, commercial work included."],
  ["Offline", "No API key and no network calls. Runs in the browser, a worker, Node or Python."],
  ["0 deps", "The npm and PyPI packages add nothing to your install beyond the marks you use."],
  ["Sourced", "Official marks come from owners' press kits, with source URLs recorded. Owners can ask for changes or removal."],
];

export function OpenSource() {
  const [ref, inView] = useInView<HTMLUListElement>(0.2);
  return (
    <ul ref={ref} className={`grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 ${inView ? "in" : ""}`}>
      {PILLARS.map(([title, body], i) => (
        <li key={title} className="ma-reveal rounded-xl border border-line bg-sheet p-6" style={{ ["--d" as string]: `${i * 80}ms` }}>
          <p className="font-display text-3xl font-bold tracking-tight">{title}</p>
          <p className="mt-3 text-sm leading-relaxed text-ink-2">{body}</p>
        </li>
      ))}
    </ul>
  );
}

const FAQ: Array<[string, string]> = [
  [
    "Is AtlasLogo free?",
    "Yes. The code, statement matcher, category icons and city artwork are MIT licensed. Sponsors fund new country packs, but nothing is behind a paywall.",
  ],
  [
    "Who owns the bank and merchant logos?",
    "Their owners. They are listed so you can identify a bank, card or merchant in your product, never to imply endorsement. Brand owners can request an update or removal on GitHub and it is handled within 7 days.",
  ],
  [
    "Does the matcher send my data anywhere?",
    "No. Matching runs entirely on your device against the bundled catalog, in JavaScript or Python. There is no API key and no network request.",
  ],
  [
    "Which tools and frameworks are supported?",
    "Figma, Sketch or Keynote via SVG and PNG; React, Vue and Svelte components; a shadcn registry; a Python package; and a CLI that answers in JSON for coding agents.",
  ],
  [
    "My country isn't here yet. What now?",
    "Vote for the next pack on the sponsor page, or open a pull request with your country's banks and merchants. Contributions are welcome.",
  ],
];

export function Faq() {
  return (
    <div className="border-t border-line">
      {FAQ.map(([q, a], i) => (
        <details key={q} open={i === 0} className="group border-b border-line">
          <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-bold [&::-webkit-details-marker]:hidden">
            {q}
            <Plus className="h-5 w-5 shrink-0 text-mute transition-transform group-open:rotate-45 group-open:text-accent" />
          </summary>
          <p className="max-w-[46em] pb-6 leading-relaxed text-ink-2">{a}</p>
        </details>
      ))}
    </div>
  );
}

const ROW_A = MARKS.slice(0, 14);
const ROW_B = MARKS.slice(14, 28);

function Row({ marks, reverse = false }: { marks: UnifiedItem[]; reverse?: boolean }) {
  return (
    <div className={`ma-row flex w-max gap-3.5 ${reverse ? "rev" : ""}`}>
      {[...marks, ...marks].map((m, i) => (
        <span key={i} className="flex h-20 w-40 items-center justify-center rounded-lg bg-plate p-5">
          <LogoMark item={m} className="h-full w-full object-contain" />
        </span>
      ))}
    </div>
  );
}

// Runway lamps, two rows; the far end (top) lights last so the chase runs toward the button.
const LAMPS = Array.from({ length: 12 }, (_, i) => ({ top: 12 + i * 22, d: `${((11 - i) / 12) * 1.4}s` }));

export function FinalCta() {
  const [ref, inView] = useInView<HTMLElement>(0.3);
  return (
    <section ref={ref} id="start" className={`overflow-hidden pt-24 text-center sm:pt-36 ${inView ? "in" : ""}`}>
      <p className="font-mono text-[11px] tracking-[0.14em] text-mute">AL·001 · ARRIVING AT GATE GO</p>
      <h2 className="mx-auto mt-4 max-w-[10em] px-4 text-[clamp(44px,7vw,88px)] font-bold leading-[0.95]">
        Start with one mark<span className="text-accent">.</span>
      </h2>
      <div className="relative z-10 mt-8 flex flex-wrap justify-center gap-3 px-4">
        <Link href="/logos" className="ma-cta-glow inline-flex min-h-12 items-center gap-2 rounded-lg bg-accent px-6 text-sm font-bold text-white transition-colors hover:bg-ink hover:text-paper">
          Browse {allItems.length} logos <ArrowRight className="h-4 w-4" />
        </Link>
        <Link href="/docs" className="inline-flex min-h-12 items-center rounded-lg border border-line-strong px-6 text-sm font-bold hover:border-ink">
          Read the docs
        </Link>
      </div>
      {/* A runway leading up to the buttons, drawn flat and tilted away. */}
      <div aria-hidden className="relative mx-auto -mt-2 h-[200px] w-full max-w-[560px] [perspective:700px]">
        <div className="absolute inset-x-0 top-0 h-[280px] origin-top rounded-md bg-gradient-to-b from-well to-sheet [transform:rotateX(62deg)]">
          {LAMPS.map((l, i) => (
            <span key={i}>
              <span className="ma-lamp absolute left-8 h-2 w-2 rounded-full" style={{ top: l.top, ["--d" as string]: l.d }} />
              <span className="ma-lamp absolute right-8 h-2 w-2 rounded-full" style={{ top: l.top, ["--d" as string]: l.d }} />
            </span>
          ))}
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className="absolute left-1/2 h-6 w-1.5 -translate-x-1/2 bg-line-strong" style={{ top: 12 + i * 46 }} />
          ))}
        </div>
      </div>
      <div aria-hidden className="ma-fade-x mt-6 flex flex-col gap-3.5 pb-4">
        <Row marks={ROW_A} />
        <Row marks={ROW_B} reverse />
      </div>
    </section>
  );
}

/** Oversized footer wordmark that lights up letter by letter, like an airport sign at arrival. */
export function Wordmark() {
  const [ref, inView] = useInView<HTMLParagraphElement>(0.4);
  return (
    <p
      ref={ref}
      aria-hidden
      className={`mx-auto flex max-w-[1240px] items-end gap-[0.06em] px-4 pb-8 text-[clamp(40px,16vw,230px)] font-bold leading-none tracking-[-0.06em] sm:px-6 sm:pb-12 ${inView ? "in" : ""}`}
    >
      <span>
        {"AtlasLogo".split("").map((c, i) => (
          <span key={i} className="ma-sign" style={{ ["--d" as string]: `${i * 90}ms` }}>
            {c}
          </span>
        ))}
      </span>
      <span className="ma-sign-sq mb-[0.18em] inline-block h-[0.14em] w-[0.14em]" style={{ ["--d" as string]: "900ms" }} />
    </p>
  );
}
