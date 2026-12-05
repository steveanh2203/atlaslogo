import { ArrowRight, Check, Copy } from "lucide-react";
import { data } from "../lib/matcher";
import { allItems, useCopy } from "../lib/catalog";
import { LogoMark } from "./LogoMark";
import { Link } from "../lib/route";

// Brand marks only; a stable shuffle so neighbours are mixed kinds and countries.
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);
export const MARKS = allItems
  .filter((i) => i.kind === "bank" || i.kind === "merchant" || i.kind === "network")
  .sort((a, b) => hash(a.id) - hash(b.id));

const DURATIONS = [38, 52, 44, 60, 40, 56, 46];
// Each column takes every 7th mark from its own offset, so no mark repeats across columns.
const COLUMNS = DURATIONS.map((dur, c) => ({ dur, marks: MARKS.filter((_, i) => i % DURATIONS.length === c).slice(0, 8) }));

export function Hero() {
  const { copiedKey, copy } = useCopy();
  return (
    <section id="wall" aria-label="AtlasLogo" className="relative overflow-hidden border-b border-line">
      <div aria-hidden className="ma-glow pointer-events-none absolute left-1/2 top-[340px] h-[500px] w-[900px] -translate-x-1/2" />
      <div className="relative mx-auto max-w-[1240px] px-4 pt-16 text-center sm:px-6 md:pt-24">
        <p className="font-mono text-xs text-mute">
          <span className="text-accent">●</span> Open source · MIT · v{data.version}
        </p>
        <h1 className="mx-auto mt-5 max-w-[11em] text-[clamp(44px,7.4vw,96px)] font-bold leading-[0.95]">
          <span className="ma-line">
            <span>An endless wall of</span>
          </span>
          <span className="ma-line">
            <span style={{ animationDelay: "90ms" }}>
              real brand marks<span className="text-accent">.</span>
            </span>
          </span>
        </h1>
        <p className="mx-auto mt-6 max-w-[34em] text-base leading-relaxed text-ink-2 md:text-lg">
          {MARKS.length} bank, card and merchant logos from {data.countries.length} countries, plus MIT icons and city artwork. Download SVG or PNG,
          paste into Figma, or install them as components.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/logos" className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-accent px-6 text-sm font-bold text-white transition-colors hover:bg-ink hover:text-paper">
            Browse the library <ArrowRight className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => copy("npx atlaslogo add chase visa", "hero")}
            className="hidden min-h-12 items-center gap-3 rounded-lg border border-line-strong px-4 font-mono text-sm hover:border-ink sm:inline-flex"
          >
            <span className="text-accent">$</span> npx atlaslogo add chase visa
            {copiedKey === "hero" ? <Check className="h-4 w-4 text-accent" /> : <Copy className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <div className="relative mt-4">
        {/* Decorative: the real catalog drifting past. Every mark is browsable in /logos. */}
        <div aria-hidden className="ma-stage pointer-events-none relative h-[380px] overflow-hidden md:h-[600px]">
          <div className="ma-plane absolute left-1/2 top-0 grid w-[1400px] grid-cols-7 gap-[18px]">
            {COLUMNS.map((col, c) => (
              <div key={c} className={`ma-col flex flex-col gap-[18px] ${c % 2 ? "down" : ""}`} style={{ animationDuration: `${col.dur}s` }}>
                {[...col.marks, ...col.marks].map((m, i) => (
                  <span key={i} className="flex h-24 items-center justify-center rounded-lg bg-plate p-[14%]">
                    <LogoMark item={m} className="h-full w-full object-contain" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}
