// City artwork as a passport: seals are inked onto the pages one by one, the page turns, and a blank slot waits for the next pack.
import { useEffect, useState, type CSSProperties } from "react";
import { RotateCcw } from "lucide-react";
import { data } from "../lib/matcher";
import { itemByKey, type UnifiedItem } from "../lib/catalog";
import { prefersReducedMotion, useInView } from "../lib/motion";
import { Link } from "../lib/route";
import { LogoMark } from "./LogoMark";
import { Segmented } from "./LogoDialog";

type Variant = "seal" | "duotone" | "line";

// Where each entry lands. shortcut: laid out for five cities; a sixth needs a new spread here.
const SPOTS: Array<{ page: "left" | "front" | "back" | "right"; left: string; top: string; r: string }> = [
  { page: "left", left: "9%", top: "12%", r: "-8deg" },
  { page: "left", left: "43%", top: "52%", r: "7deg" },
  { page: "front", left: "28%", top: "28%", r: "-4deg" },
  { page: "back", left: "26%", top: "30%", r: "9deg" },
  { page: "right", left: "10%", top: "11%", r: "-5deg" },
];
const CITIES = data.atlas.slice(0, SPOTS.length);
// step: how many entries are inked (the sixth is the empty slot); flip turns the page after Paris.
const TIMELINE: Array<[number, number, boolean]> = [
  [300, 1, false],
  [1000, 2, false],
  [1700, 3, false],
  [2700, 3, true],
  [3700, 4, true],
  [4400, 5, true],
  [5100, 6, true],
];

const PAPER = "ma-paper absolute inset-0 overflow-hidden";
const SHADE_L = "shadow-[inset_-18px_0_24px_-18px_rgb(0_0_0/0.35)] rounded-l-lg";
const SHADE_R = "shadow-[inset_18px_0_24px_-18px_rgb(0_0_0/0.35)] rounded-r-lg";

function Head({ left, n }: { left: string; n: string }) {
  return (
    <p className="absolute inset-x-[7%] top-[4%] flex justify-between font-mono text-[9px] tracking-[0.14em] opacity-60 sm:text-[10px]">
      <span>{left}</span>
      <span>{n}</span>
    </p>
  );
}

export function Passport({ onOpen }: { onOpen: (it: UnifiedItem) => void }) {
  const [variant, setVariant] = useState<Variant>("seal");
  const [ref, inView] = useInView<HTMLDivElement>(0.35);
  const [step, setStep] = useState(0);
  const [flip, setFlip] = useState(false);
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (prefersReducedMotion()) {
      setStep(6);
      setFlip(true);
      return;
    }
    const ids = TIMELINE.map(([ms, s, f]) =>
      window.setTimeout(() => {
        setStep(s);
        setFlip(f);
      }, ms)
    );
    return () => ids.forEach(window.clearTimeout);
  }, [inView, run]);

  const replay = () => {
    setStep(0);
    setFlip(false);
    setRun((r) => r + 1);
  };

  const stamp = (i: number) => {
    const city = CITIES[i];
    const base = city && itemByKey.get(`atlas:${city.id}`);
    if (!base || step <= i) return null;
    const it = { ...base, logoFile: city.logos[variant].file };
    const spot = SPOTS[i];
    return (
      <button
        key={`${city.id}-${run}`}
        type="button"
        onClick={() => onOpen(it)}
        className="ma-ink absolute w-[44%] text-center"
        style={{ left: spot.left, top: spot.top, ["--r" as string]: spot.r } as CSSProperties}
      >
        <LogoMark key={variant} item={it} className="aspect-square w-full mix-blend-multiply" />
        <span className="mt-1 hidden font-mono text-[10px] tracking-[0.08em] opacity-75 sm:block">
          {city.name.toUpperCase()} · ENTRY {String(i + 1).padStart(2, "0")}
        </span>
      </button>
    );
  };
  const on = (page: (typeof SPOTS)[number]["page"]) => SPOTS.map((s, i) => (s.page === page ? stamp(i) : null));

  return (
    <div ref={ref} className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <Segmented
          label="Artwork style"
          value={variant}
          onChange={setVariant}
          options={[
            ["seal", "Seal"],
            ["duotone", "Duotone"],
            ["line", "Line"],
          ]}
        />
        <ul className="mt-6 border-t border-line">
          {CITIES.map((city, i) => {
            const base = itemByKey.get(`atlas:${city.id}`);
            if (!base) return null;
            return (
              <li key={city.id} className="border-b border-line">
                <button
                  type="button"
                  onClick={() => onOpen({ ...base, logoFile: city.logos[variant].file })}
                  className={`flex min-h-12 w-full items-baseline gap-4 py-3 text-left font-mono text-xs transition-opacity duration-500 hover:opacity-100 ${step > i ? "opacity-100" : "opacity-35"}`}
                >
                  <span className="text-accent">{String(i + 1).padStart(2, "0")}</span>
                  <span className="w-24 font-sans text-sm font-bold text-ink">{city.name}</span>
                  <span className="text-mute">{city.coordinates}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <Link href="/logos?type=atlas" className="inline-flex min-h-11 items-center rounded-lg bg-accent px-5 text-sm font-bold text-white transition-colors hover:bg-ink hover:text-paper">
            Browse city artwork
          </Link>
          <button type="button" onClick={() => setFlip((f) => !f)} className="min-h-11 text-sm text-ink-2 underline-offset-4 hover:text-ink hover:underline">
            Turn page
          </button>
          <button type="button" onClick={replay} aria-label="Replay the stamping" className="inline-flex min-h-11 items-center gap-1.5 text-sm text-mute hover:text-ink">
            <RotateCcw className="h-4 w-4" /> Replay
          </button>
        </div>
      </div>

      <div className="px-2.5 lg:col-span-8">
        <div className="relative mx-auto aspect-[780/540] w-full max-w-[780px] [perspective:2200px]">
          <div aria-hidden className="absolute -inset-2.5 rounded-[14px] bg-[#1c2a3f] shadow-[0_40px_90px_-30px_rgb(0_0_0/0.9)]" />
          <div className="absolute inset-y-0 left-0 w-1/2">
            <div className={`${PAPER} ${SHADE_L}`}>
              <Head left="ATLASLOGO · CITY ATLAS" n="01" />
              {on("left")}
            </div>
          </div>
          <div className="absolute inset-y-0 right-0 w-1/2">
            <div className={`${PAPER} ${SHADE_R}`}>
              <Head left="VISAS" n="04" />
              {on("right")}
              {step >= 6 && (
                <Link
                  href="/sponsor"
                  className="ma-pop absolute left-[46%] top-[55%] flex aspect-square w-[38%] items-center justify-center rounded-full border-[1.5px] border-dashed border-current p-2 text-center font-mono text-[9px] leading-relaxed opacity-60 transition-opacity hover:opacity-100 sm:text-[11px]"
                >
                  <span>
                    <span className="hidden sm:inline">
                      next pack
                      <br />
                      next city
                      <br />
                    </span>
                    vote →
                  </span>
                </Link>
              )}
            </div>
          </div>
          {/* The leaf turns on the spine: Paris on its front, Berlin on its back. */}
          <div
            className="absolute inset-y-0 right-0 z-10 w-1/2 origin-left transition-transform duration-1000 ease-[cubic-bezier(.65,0,.35,1)] [transform-style:preserve-3d]"
            style={{ transform: flip ? "rotateY(-180deg)" : "none" }}
          >
            <div className={`${PAPER} ${SHADE_R} [backface-visibility:hidden]`} inert={flip}>
              <Head left="VISAS" n="02" />
              {on("front")}
            </div>
            <div className={`${PAPER} ${SHADE_L} [backface-visibility:hidden] [transform:rotateY(180deg)]`} inert={!flip}>
              <Head left="VISAS" n="03" />
              {on("back")}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
