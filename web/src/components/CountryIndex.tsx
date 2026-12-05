import { ArrowRight, ArrowUpRight } from "lucide-react";
import { COUNTRY_LABEL, COUNTRY_ORDER, allItems } from "../lib/catalog";
import { useInView } from "../lib/motion";
import { Link } from "../lib/route";
import { CountryFlag } from "./CountryFlag";
import { LogoMark } from "./LogoMark";

const CARDS = COUNTRY_ORDER.map((c) => {
  const items = allItems.filter((i) => i.country === c);
  const brands = items.filter((i) => i.kind === "bank" || i.kind === "merchant" || i.kind === "network");
  const marks = brands.slice(0, 3);
  return { c, count: items.length, marks };
});

/** Landing teaser for the library: one card per country pack, each opening /logos already filtered. */
export function CountryIndex() {
  const [ref, inView] = useInView<HTMLDivElement>(0.15);
  return (
    <div ref={ref} className={inView ? "in" : ""}>
      <ul className="grid grid-cols-2 border-l border-t border-line md:grid-cols-3 lg:grid-cols-6">
        {CARDS.map(({ c, count, marks }, i) => (
          <li key={c} className="ma-reveal border-r border-b border-line" style={{ ["--d" as string]: `${i * 70}ms` }}>
            <Link href={`/logos?country=${c}`} className="group flex h-full flex-col p-5 transition-colors hover:bg-sheet">
              <span className="flex items-start justify-between gap-2">
                <CountryFlag code={c} className="h-7 w-10" />
                <ArrowUpRight className="h-5 w-5 text-mute transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
              </span>
              <span className="mt-8 font-bold">{COUNTRY_LABEL[c] ?? c}</span>
              <span className="font-mono text-xs text-mute">{count} logos</span>
              <span className="mt-4 grid grid-cols-3 gap-1.5">
                {marks.map((m) => (
                  <span key={m.key} className="flex h-10 items-center justify-center rounded-lg border border-line bg-plate">
                    <LogoMark item={m} className={m.kind === "bank" ? "h-auto max-h-5 w-4/5" : "h-6 w-6"} />
                  </span>
                ))}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link
        href="/logos"
        className="ma-reveal group mt-6 flex items-center justify-between gap-4 border border-ink px-5 py-5 transition-colors hover:bg-ink hover:text-paper"
        style={{ ["--d" as string]: "480ms" }}
      >
        <span className="text-xl font-bold tracking-tight sm:text-2xl">Browse all {allItems.length} logos</span>
        <span className="flex items-center gap-3 font-mono text-xs text-mute group-hover:text-paper/70">
          <span className="hidden sm:inline">search · filter · download</span>
          <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
        </span>
      </Link>
    </div>
  );
}
