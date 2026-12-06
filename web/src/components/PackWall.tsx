// Country packs as a logo wall: pick a flag and the wall re-deals with that pack's real marks.
// It tours the packs on its own until the visitor picks one.
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import sponsorData from "../generated/sponsor.json";
import { data } from "../lib/matcher";
import { allItems } from "../lib/catalog";
import { prefersReducedMotion, useInView } from "../lib/motion";
import { Link } from "../lib/route";
import { CountryFlag } from "./CountryFlag";
import { LogoMark } from "./LogoMark";

const WALL = 12;
const PACKS = data.countries.map((c) => {
  const items = allItems.filter((i) => i.country === c.code);
  const banks = items.filter((i) => i.kind === "bank");
  const merchants = items.filter((i) => i.kind === "merchant");
  return { code: c.code, name: c.name, banks: banks.length, merchants: merchants.length, total: items.length, marks: [...banks, ...merchants].slice(0, WALL) };
});

export function PackWall() {
  const [ref, inView] = useInView<HTMLDivElement>(0.3);
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState(false);

  useEffect(() => {
    if (!inView || picked || prefersReducedMotion()) return;
    const id = window.setInterval(() => setAt((i) => (i + 1) % PACKS.length), 3500);
    return () => window.clearInterval(id);
  }, [inView, picked]);
  const p = PACKS[at];

  return (
    <div ref={ref} className="mb-12 rounded-2xl border border-line bg-sheet p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Country packs">
        {PACKS.map((c, i) => (
          <button
            key={c.code}
            type="button"
            aria-pressed={i === at}
            onClick={() => {
              setAt(i);
              setPicked(true);
            }}
            className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 text-sm font-bold transition-colors ${i === at ? "border-ink bg-ink text-paper" : "border-line text-ink-2 hover:border-line-strong hover:text-ink"}`}
          >
            <CountryFlag code={c.code} className="h-4 w-6" />
            {c.code.toUpperCase()}
          </button>
        ))}
        <span className="ml-auto hidden font-mono text-[11px] text-mute sm:inline">
          {p.banks} banks · {p.merchants} merchants
        </span>
      </div>

      {/* Keyed by country so the plates re-deal on every switch. */}
      <ul key={p.code} className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6" aria-label={`${p.name} pack`}>
        {p.marks.map((m, i) => (
          <li key={m.key} className="ma-pop flex h-20 items-center justify-center rounded-lg bg-plate sm:h-24" style={{ animationDelay: `${i * 45}ms` }}>
            <LogoMark item={m} className={m.kind === "bank" ? "h-auto max-h-8 w-3/5" : "h-10 w-10"} />
          </li>
        ))}
      </ul>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/logos?country=${p.code}`} className="group inline-flex min-h-11 items-center gap-2 font-bold hover:text-accent">
          Open all {p.total} {p.name} logos
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Link>
        <span className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-mute">
          Next packs, by request:
          {sponsorData.nextCountriesVote.map((n) => (
            <Link key={n.code} href="/sponsor" className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-dashed border-line-strong px-2.5 text-ink-2 hover:border-accent hover:text-ink">
              <CountryFlag code={n.code} className="h-3 w-[18px]" />
              {n.code.toUpperCase()}
            </Link>
          ))}
        </span>
      </div>
    </div>
  );
}
