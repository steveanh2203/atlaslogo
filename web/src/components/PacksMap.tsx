// Country packs on a dot map: live packs glow, packs up for vote are hollow. Hover or focus a pin to fan out its marks.
import { useEffect, useState, type CSSProperties } from "react";
import sponsorData from "../generated/sponsor.json";
import { data } from "../lib/matcher";
import { allItems } from "../lib/catalog";
import { prefersReducedMotion, useInView } from "../lib/motion";
import { Link } from "../lib/route";
import { LogoMark } from "./LogoMark";
import { WORLD } from "../lib/world-dots";

// Real coastlines (Natural Earth 110m), pre-baked into a dot grid by scripts/world-dots.mjs.
const CELL = 12;
const W = WORLD.cols * CELL;
const H = WORLD.rows * CELL;
const DOTS = WORLD.runs.flatMap((runs, r) =>
  runs.flatMap(([a, b]) =>
    Array.from({ length: b - a + 1 }, (_, k) => [
      (a + k) * CELL + CELL / 2,
      r * CELL + CELL / 2,
    ]),
  ),
);

// Rough country centres. shortcut: a new pack needs an entry here before it gets a pin.
const CENTRE: Record<string, [number, number]> = {
  us: [39, -98],
  gb: [53, -2],
  fr: [46.5, 2.5],
  de: [51, 10],
  jp: [36.5, 138.5],
  kr: [36.5, 127.8],
  sg: [1.35, 103.8],
  ca: [56, -106],
  au: [-25, 134],
};
const at = (code: string) => {
  const [lat, lon] = CENTRE[code];
  return {
    x: (((lon + 180) / WORLD.step) * CELL) / W,
    y: (((WORLD.north - lat) / WORLD.step) * CELL) / H,
  };
};
const place = (p: { x: number; y: number }): CSSProperties => ({
  left: `${p.x * 100}%`,
  top: `${p.y * 100}%`,
});
// Short labels sit where they don't collide in crowded Europe.
const LABEL: Record<string, string> = {
  gb: "right-full mr-1 bottom-1/2",
  fr: "right-full mr-1 top-1/2",
  de: "left-full ml-1 bottom-1/2",
  kr: "right-full mr-1",
};

const PACKS = data.countries
  .filter((c) => CENTRE[c.code])
  .map((c) => {
    const items = allItems.filter((i) => i.country === c.code);
    const banks = items.filter((i) => i.kind === "bank");
    const merchants = items.filter((i) => i.kind === "merchant");
    return {
      code: c.code,
      name: c.name,
      banks: banks.length,
      merchants: merchants.length,
      city: data.atlas.find((a) => a.country === c.code)?.name,
      marks: [banks[0], banks[1], merchants[0]].filter(Boolean),
      ...at(c.code),
    };
  });
const NEXT = sponsorData.nextCountriesVote
  .filter((n) => CENTRE[n.code])
  .map((n) => ({ ...n, ...at(n.code) }));
const FAN = [
  [-100, -9],
  [0, 0],
  [100, 9],
];

export function PacksMap() {
  const [ref, inView] = useInView<HTMLDivElement>(0.3);
  const [auto, setAuto] = useState(0);
  const [hover, setHover] = useState<string | null>(null);

  // Tour the live packs until the visitor points at one.
  useEffect(() => {
    if (!inView || hover || prefersReducedMotion()) return;
    const id = window.setInterval(
      () => setAuto((i) => (i + 1) % PACKS.length),
      3000,
    );
    return () => window.clearInterval(id);
  }, [inView, hover]);
  const open = hover ?? (inView ? PACKS[auto]?.code : null);

  return (
    <div
      ref={ref}
      className="mb-12 hidden md:block"
      onMouseLeave={() => setHover(null)}
    >
      {/* Pins are placed in % of this box, so it must hold only the map. */}
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full text-line-strong"
          aria-hidden
        >
          {DOTS.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={2.6} fill="currentColor" />
          ))}
        </svg>

        {NEXT.map((n) => (
          <Link
            key={n.code}
            href="/sponsor"
            style={place(n)}
            aria-label={`${n.name}: vote for this pack`}
            className="group absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
          >
            <span className="h-3 w-3 rounded-full border-[1.5px] border-dashed border-mute transition-colors group-hover:border-accent" />
            <span
              className={`absolute whitespace-nowrap font-mono text-[10px] text-mute group-hover:text-ink ${LABEL[n.code] ?? "left-full ml-1"}`}
            >
              {n.code.toUpperCase()}
              <span className="hidden text-accent group-hover:inline group-focus-visible:inline">
                {" "}
                · vote next
              </span>
            </span>
          </Link>
        ))}

        {PACKS.map((p) => {
          const on = open === p.code;
          const align =
            p.x > 0.75
              ? "right-[-40px]"
              : p.x < 0.2
                ? "left-[-40px]"
                : "left-1/2 -translate-x-1/2";
          return (
            <Link
              key={p.code}
              href={`/logos?country=${p.code}`}
              style={{ ...place(p), zIndex: on ? 10 : 1 }}
              onMouseEnter={() => setHover(p.code)}
              onFocus={() => setHover(p.code)}
              onBlur={() => setHover(null)}
              aria-label={`${p.name}: ${p.banks} banks, ${p.merchants} merchants. Open in the library`}
              className="absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
            >
              <span
                aria-hidden
                className="ma-ping absolute h-3 w-3 rounded-full border-[1.5px] border-accent"
              />
              <span
                aria-hidden
                className="h-3 w-3 rounded-full bg-accent shadow-[0_0_14px_3px_rgb(255_79_0/0.6)]"
              />
              <span
                aria-hidden
                className={`absolute whitespace-nowrap font-mono text-[11px] text-ink ${LABEL[p.code] ?? "left-full ml-1"}`}
              >
                {p.code.toUpperCase()}
              </span>
              <span
                aria-hidden
                className={`pointer-events-none absolute top-8 w-[300px] text-center transition-[opacity,translate,visibility] duration-500 ${align} ${on ? "visible opacity-100" : "invisible -translate-y-2 opacity-0"}`}
              >
                <span className="relative block h-[70px]">
                  {p.marks.map((m, k) => (
                    <span
                      key={m.key}
                      className="absolute left-1/2 top-0 -ml-[54px] flex h-[66px] w-[108px] origin-[50%_140%] items-center justify-center rounded-lg bg-plate shadow-[0_14px_30px_-10px_rgb(0_0_0/0.7)] transition-transform duration-500"
                      style={{
                        transform: on
                          ? `translateX(${FAN[k][0]}px) rotate(${FAN[k][1]}deg)`
                          : "none",
                        transitionDelay: on ? `${k * 40}ms` : "0ms",
                      }}
                    >
                      <LogoMark item={m} className="max-h-[52%] max-w-[70%]" />
                    </span>
                  ))}
                </span>
                <span className="mt-5 block font-display text-xl font-bold">
                  {p.name}
                </span>
                <span className="font-mono text-[11px] text-ink-2">
                  {p.banks} banks · {p.merchants} merchants
                  {p.city ? ` · ${p.city}` : ""}
                </span>
              </span>
            </Link>
          );
        })}
      </div>
      <p className="mt-4 text-right font-mono text-[11px] text-mute">
        <span className="text-accent">●</span> live pack &nbsp; ○ next · vote on
        the sponsor page
      </p>
    </div>
  );
}
