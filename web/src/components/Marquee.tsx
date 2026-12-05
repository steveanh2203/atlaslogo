// Stats as an airport departures board: split-flap cells shuffle, then settle on the real catalog counts.
import sponsorData from "../generated/sponsor.json";
import { useInView } from "../lib/motion";
import { Link } from "../lib/route";

const POOL = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const NOISE = 6;

/** One word of split-flap cells. Cells roll through NOISE glyphs once an ancestor gets `.in`. */
export function Flap({ text, width, delay = 0, tone = "" }: { text: string; width: number; delay?: number; tone?: string }) {
  const chars = text.toUpperCase().padEnd(width).slice(0, width).split("");
  return (
    <span className={`flex gap-[2px] ${tone || "text-[#f4f4f1]"}`}>
      {chars.map((ch, i) => (
        <span key={i} className="ma-flap-cell">
          <span className="ma-flap-strip" style={{ ["--d" as string]: `${delay + i * 35}ms` }}>
            {Array.from({ length: NOISE }, (_, k) => (
              <span key={k}>{POOL[(i * 7 + k * 11 + text.length * 3) % POOL.length]}</span>
            ))}
            <span>{ch === " " ? " " : ch}</span>
          </span>
        </span>
      ))}
    </span>
  );
}

const cols = (n: number) => ({ width: `calc(${n} * (var(--cw) + 2px) - 2px)` });
const GATE: Record<string, string> = { "Category icons": "MCC", "City artworks": "ART", "Country packs": "PKS" };
const COLUMNS = [
  ["Flight", 6, "hidden md:flex"],
  ["Destination", 18, "flex"],
  ["Count", 3, "flex"],
  ["Gate", 3, "hidden md:flex"],
  ["Status", 9, "hidden lg:flex"],
] as const;

export function Stats({ stats }: { stats: Array<[number, string]> }) {
  const [ref, inView] = useInView<HTMLDivElement>(0.3);
  const rows = [
    ...stats.map(([value, label], i) => ({ cells: [`AL ${101 + i}`, label, String(value).padStart(3), GATE[label] ?? "LIB", "ON TIME"], tone: "text-[#8fd16a]" })),
    { cells: [`AL ${101 + stats.length}`, sponsorData.nextCountriesVote.map((c) => c.code).join(" "), "---", "SPN", "VOTE OPEN"], tone: "text-accent" },
  ];
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6">
      <div
        ref={ref}
        aria-hidden
        className={`overflow-hidden rounded-xl border border-white/10 bg-[#0a0a0c] p-4 shadow-[0_40px_80px_-40px_rgb(0_0_0/0.9)] [--chh:24px] [--cw:11px] sm:p-6 sm:[--chh:30px] sm:[--cw:18px] lg:[--chh:36px] lg:[--cw:22px] ${inView ? "in" : ""}`}
      >
        <div className="flex gap-4 font-mono text-[10px] uppercase tracking-[0.14em] text-[#8b8c92] lg:gap-6">
          {COLUMNS.map(([name, n, show]) => (
            <span key={name} className={show} style={cols(n)}>
              {name}
            </span>
          ))}
        </div>
        {rows.map((r, ri) => (
          <div key={ri} className="mt-2 flex gap-4 lg:gap-6">
            {COLUMNS.map(([name, n, show], ci) => (
              <span key={name} className={show}>
                <Flap text={r.cells[ci]} width={n} delay={ri * 90 + ci * 120} tone={ci === 4 || (ri === rows.length - 1 && ci === 2) ? r.tone : ""} />
              </span>
            ))}
          </div>
        ))}
      </div>
      <dl className="sr-only">
        {stats.map(([value, label]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <Link href="/sponsor" className="mt-3 inline-flex min-h-9 items-center gap-2 font-mono text-[11px] text-mute hover:text-ink">
        <span className="animate-pulse text-accent">●</span> AL {101 + stats.length} waits for your vote: pick the next country pack
      </Link>
    </div>
  );
}
