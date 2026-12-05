// Chapter rail drawn as a flight route: the plane is the scroll position, each landing section is a station.
import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "../lib/motion";

const STOPS = [
  ["wall", "WAL", "The wall"],
  ["library", "LIB", "Library"],
  ["packs", "PKS", "Country packs"],
  ["matcher", "MCH", "Matcher"],
  ["icons", "MCC", "Category icons"],
  ["artwork", "ART", "City artwork"],
  ["use", "USE", "Use it your way"],
  ["start", "GO", "Start"],
] as const;

// Identical S-curves mirrored left and right, so stations sit at equal lengths along the path.
const SEG = 52;
const X = 18;
const ROUTE =
  `M ${X} 0` +
  STOPS.slice(1)
    .map((_, i) => {
      const s = i % 2 ? -10 : 10;
      const y = i * SEG;
      return ` C ${X + s} ${y + SEG / 3} ${X + s} ${y + (2 * SEG) / 3} ${X} ${y + SEG}`;
    })
    .join("");
const HEIGHT = (STOPS.length - 1) * SEG;
const LAST = STOPS.length - 1;

export function FlightPath() {
  const plane = useRef<HTMLDivElement>(null);
  const trail = useRef<SVGPathElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let raf = 0;
    let last = -1;
    const update = () => {
      raf = 0;
      // A station is reached when its section's top passes the upper third of the viewport.
      const line = window.scrollY + window.innerHeight / 3;
      const tops = STOPS.map(([id]) => {
        const el = document.getElementById(id);
        return el ? el.getBoundingClientRect().top + window.scrollY : Infinity;
      });
      let i = 0;
      while (i < LAST && line >= tops[i + 1]) i++;
      const span = tops[i + 1] - tops[i];
      const t = i === LAST || !Number.isFinite(span) ? i : i + Math.min(1, Math.max(0, (line - tops[i]) / span));
      const pct = (t / LAST) * 100;
      if (plane.current) plane.current.style.offsetDistance = `${pct}%`;
      if (trail.current) trail.current.style.strokeDashoffset = String(100 - pct);
      const near = Math.floor(t + 0.15);
      if (near !== last) {
        last = near;
        setActive(near);
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(raf);
    };
  }, []);

  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });

  return (
    <nav aria-label="Page chapters" className="fixed right-3 top-1/2 z-20 hidden -translate-y-1/2 xl:block">
      <div className="relative w-9" style={{ height: HEIGHT }}>
        <svg aria-hidden className="absolute inset-0 overflow-visible" width="36" height={HEIGHT} viewBox={`0 0 36 ${HEIGHT}`}>
          <path d={ROUTE} fill="none" stroke="var(--color-line-strong)" strokeWidth="1.5" strokeDasharray="2 5" strokeLinecap="round" />
          <path ref={trail} d={ROUTE} fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinecap="round" pathLength={100} strokeDasharray="100" strokeDashoffset="100" />
        </svg>
        <div
          ref={plane}
          aria-hidden
          className="pointer-events-none absolute left-0 top-0 h-5 w-5 drop-shadow-[0_0_6px_rgb(255_79_0/0.7)]"
          style={{ offsetPath: `path("${ROUTE}")`, offsetRotate: "auto", offsetAnchor: "center" }}
        >
          <svg viewBox="0 0 24 24" className="h-full w-full fill-accent">
            <path d="M21 12c0-.8-.7-1.2-1.4-1.2H15L10 3H8l2.6 7.8H5.5L4 8.7H2.5l1 3.3-1 3.3H4l1.5-2.1h5.1L8 21h2l5-7.8h4.6c.7 0 1.4-.4 1.4-1.2z" />
          </svg>
        </div>
        {STOPS.map(([id, code, name], i) => (
          <button
            key={id}
            type="button"
            onClick={() => go(id)}
            aria-current={i === active ? "step" : undefined}
            aria-label={`${code} · ${name}`}
            className="group absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
            style={{ left: X, top: i * SEG }}
          >
            {i === LAST && active === LAST && <span aria-hidden className="ma-ping absolute h-2.5 w-2.5 rounded-full border-[1.5px] border-accent" />}
            <span
              className={`block h-2.5 w-2.5 rounded-full border-[1.5px] transition-colors duration-300 ${
                i <= active ? "border-accent bg-accent" : "border-line-strong bg-paper group-hover:border-ink"
              } ${i === active ? "shadow-[0_0_0_4px_var(--color-paper),0_0_0_5.5px_var(--color-accent)]" : ""}`}
            />
            <span
              className={`pointer-events-none absolute right-full mr-2 whitespace-nowrap rounded-md bg-paper/90 px-2 py-1 font-mono text-[11px] backdrop-blur transition-opacity duration-300 ${
                i === active ? "text-ink opacity-100" : "text-mute opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
              }`}
            >
              <span className="text-accent">{code}</span> · {name}
              {i === LAST && active === LAST && " · landed"}
            </span>
          </button>
        ))}
      </div>
    </nav>
  );
}
