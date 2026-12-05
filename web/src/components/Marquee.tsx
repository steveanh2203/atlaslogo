// Stats as a card-terminal receipt: it prints out of the slot with the real catalog counts.
import sponsorData from "../generated/sponsor.json";
import { useInView } from "../lib/motion";
import { Link } from "../lib/route";

const Row = ({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) => (
  <div className={`flex items-baseline gap-2 ${strong ? "text-base font-bold" : ""}`}>
    <dt className="flex flex-1 items-baseline gap-2">
      {label.toUpperCase()}
      <span aria-hidden className="flex-1 border-b border-dotted border-[#1d2d50]/35" />
    </dt>
    <dd>{value}</dd>
  </div>
);

export function Stats({ stats }: { stats: Array<[number, string]> }) {
  const [ref, inView] = useInView<HTMLDivElement>(0.3);
  return (
    <div className="mx-auto grid max-w-[1240px] items-center gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1fr_380px] md:gap-16">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">The bill</p>
        <h2 className="mt-3 max-w-[12em] text-[clamp(36px,5vw,64px)] font-bold leading-[0.95] tracking-tight">
          Every mark in the catalog. Total due: $0.00<span className="text-accent">.</span>
        </h2>
        <p className="mt-5 max-w-md leading-relaxed text-ink-2">
          MIT licensed, no account, no paywall. Sponsors keep the lights on and vote on which country pack gets printed next.
        </p>
      </div>
      <div ref={ref} className={inView ? "in" : ""}>
        {/* The terminal's paper slot; the receipt slides out from under it. */}
        <div aria-hidden className="relative z-10 mx-auto h-3 rounded-full border border-line-strong bg-well shadow-[inset_0_2px_4px_rgb(0_0_0/0.6)]" />
        <div className="-mt-1.5 overflow-hidden px-4 pb-6">
          <div className="ma-print ma-receipt ma-paper px-6 pb-8 pt-7 font-mono text-[13px] leading-7 shadow-[0_24px_40px_-20px_rgb(0_0_0/0.8)]">
            <p className="text-center text-lg font-bold tracking-[0.2em]">ATLASLOGO</p>
            <p className="text-center text-[11px] tracking-[0.12em] opacity-70">OPEN SOURCE LOGO LIBRARY</p>
            <p className="mt-1 text-center text-[11px] opacity-70">MID: MIT · TID: GITHUB</p>
            <hr className="my-3 border-dashed border-[#1d2d50]/40" />
            <dl>
              {stats.map(([value, label]) => (
                <Row key={label} label={label} value={String(value)} />
              ))}
            </dl>
            <hr className="my-3 border-dashed border-[#1d2d50]/40" />
            <dl>
              <Row label="Total due" value="$0.00" strong />
              <Row label="License" value="MIT" />
            </dl>
            <p className="mt-4 text-center font-bold tracking-[0.2em] text-[#2f7d3a]">*** APPROVED ***</p>
            <p className="mt-1 text-center text-[11px] opacity-70">THANK YOU · KEEP THIS RECEIPT</p>
          </div>
        </div>
        <Link href="/sponsor" className="mt-1 flex min-h-9 items-center justify-center gap-2 font-mono text-[11px] text-mute hover:text-ink">
          <span className="text-accent">●</span> Next packs, by request: {sponsorData.nextCountriesVote.map((c) => c.code.toUpperCase()).join(" · ")}
        </Link>
      </div>
    </div>
  );
}
