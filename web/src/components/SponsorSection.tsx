import { useRef, useState } from "react";
import {
  ArrowUpRight,
  Building2,
  Check,
  Coffee,
  Compass,
  GitPullRequest,
  Heart,
  Share2,
  Sparkles,
  Star,
  Ticket,
} from "lucide-react";
import sponsorData from "../generated/sponsor.json";
import { envUrl } from "../lib/catalog";
import { useInView } from "../lib/motion";
import { CountryFlag } from "./CountryFlag";
import { BrandLogo } from "./BrandLogo";
import { Link } from "../lib/route";
import { Flap } from "./Marquee";

interface CountryMeta {
  city: string;
  coords: string;
  sealLabel: string;
}

const COUNTRY_META: Record<string, CountryMeta> = {
  kr: { city: "SEOUL", coords: "37.5665° N, 126.9780° E", sealLabel: "SEOUL SEAL" },
  sg: { city: "SINGAPORE", coords: "1.3521° N, 103.8198° E", sealLabel: "MARINA BAY" },
  ca: { city: "TORONTO", coords: "43.6532° N, 79.3832° W", sealLabel: "TORONTO SEAL" },
  au: { city: "SYDNEY", coords: "33.8688° S, 151.2093° E", sealLabel: "SYDNEY SEAL" },
};

const TIER_ICONS: Record<string, typeof Coffee> = {
  "coffee-fuel": Coffee,
  "community-sponsor": Compass,
  "fintech-backer": Building2,
};

const TIER_SHORT: Record<string, string> = {
  "coffee-fuel": "ONE-TIME",
  "community-sponsor": "COMMUNITY",
  "fintech-backer": "COMPANY",
};

const SHARE_COPY =
  "Just discovered AtlasLogo — an open-source, offline-first library of bank, payment network & merchant logos + statement enrichment (JS, Python, CLI, shadcn) with hand-drawn city seals. 100% MIT & free forever.";

export function SponsorSection({ githubUrl, standalone = false }: { githubUrl: string; standalone?: boolean }) {
  const [ref, inView] = useInView<HTMLDivElement>(0.1);
  const [selectedCountryCode, setSelectedCountryCode] = useState(sponsorData.nextCountriesVote[0]?.code ?? "kr");
  const [selectedTierId, setSelectedTierId] = useState("community-sponsor");
  const [backerName, setBackerName] = useState("");
  const [copiedShare, setCopiedShare] = useState(false);
  const passRef = useRef<HTMLDivElement>(null);

  const selectedCountry =
    sponsorData.nextCountriesVote.find((c) => c.code === selectedCountryCode) ?? sponsorData.nextCountriesVote[0];
  const selectedTier = sponsorData.tiers.find((t) => t.id === selectedTierId) ?? sponsorData.tiers[1] ?? sponsorData.tiers[0];
  const meta = COUNTRY_META[selectedCountry.code] ?? {
    city: selectedCountry.name.toUpperCase(),
    coords: "ATLAS EDITION",
    sealLabel: "NEXT PACK",
  };

  const displayHolder = backerName.trim() || "YOUR NAME OR TEAM";
  const checkoutUrl = envUrl(selectedTier.envKey, selectedTier.fallbackUrl);
  const serialCode = `AL-2026-${selectedCountry.code.toUpperCase()}-${selectedTier.amountUsd}`;

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(SHARE_COPY);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2200);
    } catch {
      setCopiedShare(false);
    }
  };

  const selectCompanySlot = () => {
    setSelectedTierId("fintech-backer");
    passRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <div ref={ref} className={`space-y-10 ${inView || standalone ? "in" : ""}`}>
      {/* Manifesto / Open-Source Guarantee Ribbon */}
      <div className="ma-reveal flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-paper/70 px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent">
            <Heart className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-bold text-ink">Zero paywalls. Every logo, matcher rule &amp; city seal stays MIT forever.</p>
            <p className="text-xs text-ink-2">
              Sponsorship directly funds verified official SVG maintenance, statement alias rules, and new Country Packs.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-sheet px-3 py-1 font-mono text-[11px] text-ink-2">
          <Sparkles className="h-3 w-3 text-accent" />
          100% OPEN SOURCE
        </span>
      </div>

      {/* Main Interactive Studio: Left Chooser (7 cols) + Right Tactile Patron Pass (5 cols) */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* LEFT: Interactive Mission & Tier Chooser */}
        <div className="space-y-7 lg:col-span-7">
          {/* Step 1: Stamp the Next Country Pack */}
          <div className="ma-reveal" style={{ ["--d" as string]: "60ms" }}>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-accent font-mono text-[11px] font-bold text-white">
                  1
                </span>
                <h3 className="text-base font-bold text-ink">Stamp the next Country Pack on the Atlas</h3>
              </div>
              <span className="font-mono text-[11px] text-mute">Click a country to stamp your pass</span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {sponsorData.nextCountriesVote.map((c) => {
                const active = c.code === selectedCountry.code;
                const cMeta = COUNTRY_META[c.code];
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => setSelectedCountryCode(c.code)}
                    aria-pressed={active}
                    className={`group relative flex flex-col rounded-2xl border p-4 text-left transition-all ${
                      active
                        ? "border-accent bg-accent/[0.08] shadow-[0_0_0_1px_var(--color-accent)]"
                        : "border-line bg-paper hover:border-line-strong hover:bg-paper/80"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <CountryFlag code={c.code} className="h-4 w-6" />
                        <span className="font-bold text-ink">{c.name}</span>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                          active
                            ? "bg-accent text-white"
                            : "border border-line bg-sheet text-mute group-hover:text-ink-2"
                        }`}
                      >
                        {active ? "Stamped" : c.code.toUpperCase()}
                      </span>
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-ink-2">{c.highlights}</p>
                    {cMeta && (
                      <span className="mt-2 font-mono text-[10px] text-mute">{cMeta.coords}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Choose Patronage Tier */}
          <div className="ma-reveal" style={{ ["--d" as string]: "140ms" }}>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-accent font-mono text-[11px] font-bold text-white">
                  2
                </span>
                <h3 className="text-base font-bold text-ink">Choose how you want to back AtlasLogo</h3>
              </div>
              <span className="font-mono text-[11px] text-mute">Powered by Polar.sh</span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {sponsorData.tiers.map((tier) => {
                const active = tier.id === selectedTier.id;
                const featured = tier.id === "community-sponsor";
                const Icon = TIER_ICONS[tier.id] ?? Heart;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setSelectedTierId(tier.id)}
                    aria-pressed={active}
                    className={`group relative flex flex-col rounded-2xl border p-4 text-left transition-all ${
                      active
                        ? "border-accent bg-accent/[0.08] shadow-[0_0_0_1px_var(--color-accent)]"
                        : "border-line bg-paper hover:border-line-strong"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border transition-colors ${
                          active
                            ? "border-accent/40 bg-accent text-white"
                            : "border-line bg-sheet text-ink-2 group-hover:text-ink"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      {featured && (
                        <span className="rounded-full bg-accent/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-accent">
                          Popular
                        </span>
                      )}
                    </div>

                    <p className="mt-3 text-sm font-bold leading-snug text-ink">{tier.name}</p>
                    <p className="mt-2 flex items-baseline gap-1">
                      <span className="text-2xl font-bold tracking-tight text-ink">${tier.amountUsd}</span>
                      <span className="font-mono text-[11px] text-ink-2">{tier.cadence}</span>
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-ink-2">{tier.badge}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Live Personalize Your Pass & Backer Wall */}
          <div className="ma-reveal" style={{ ["--d" as string]: "220ms" }}>
            <div className="mb-2.5 flex items-center gap-2">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-md border border-line-strong bg-paper font-mono text-[11px] font-bold text-ink-2">
                3
              </span>
              <label htmlFor="ma-backer-preview" className="text-sm font-bold text-ink">
                Preview your name or company on the Patron Pass{" "}
                <span className="font-normal text-mute">(optional)</span>
              </label>
            </div>
            <div className="relative">
              <Ticket className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
              <input
                id="ma-backer-preview"
                type="text"
                maxLength={32}
                value={backerName}
                onChange={(e) => setBackerName(e.target.value)}
                placeholder="e.g. Acme Pay, @alex, Horizon Fintech..."
                className="w-full rounded-xl border border-line-strong bg-paper py-3 pl-10 pr-4 text-sm text-ink placeholder:text-mute focus:border-accent focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* RIGHT: Live Tactile AtlasLogo Patron Passport / Boarding Pass */}
        <div
          ref={passRef}
          className="ma-reveal lg:col-span-5 lg:sticky lg:top-20"
          style={{ ["--d" as string]: "180ms" }}
        >
          <div className="ma-passport relative overflow-hidden rounded-3xl border border-line-strong">
            {/* Subtle Cartographic Grid Layer */}
            <div className="ma-passport-grid pointer-events-none absolute inset-0" aria-hidden />

            {/* Top Passport Header */}
            <div className="relative border-b border-line px-6 py-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BrandLogo className="h-5 w-5" />
                  <span className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-ink">
                    AtlasLogo Patron Pass
                  </span>
                </div>
                <span className="rounded-md border border-accent/35 bg-accent/12 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-accent">
                  {TIER_SHORT[selectedTier.id] ?? "BACKER"}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-mute">
                <span>SERIAL {serialCode}</span>
                <span>MIT OPEN ATLAS</span>
              </div>
            </div>

            {/* Middle Body: Stamp Seal + Holder + Perks */}
            <div className="relative px-6 py-5">
              {/* Holder & Live Animated Passport Ink Stamp */}
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-mute">Patron / Backer</p>
                  <p className="mt-1 truncate text-lg font-bold tracking-tight text-ink">{displayHolder}</p>

                  <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.14em] text-mute">Voted Country Pack</p>
                  <div className="mt-1 flex items-center gap-2">
                    <CountryFlag code={selectedCountry.code} className="h-3.5 w-5" />
                    <span className="text-sm font-bold text-ink">{selectedCountry.name}</span>
                  </div>
                </div>

                {/* Live Ink-Stamped Circular Passport Seal */}
                <div
                  key={selectedCountry.code}
                  className="ma-stamp-pop relative flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-full border-2 border-dashed border-accent/80 bg-accent/[0.06] p-2 text-center select-none"
                  aria-label={`Passport stamp for ${selectedCountry.name}`}
                >
                  <span className="font-mono text-[8px] font-bold uppercase tracking-[0.18em] text-accent">
                    NEXT VOTE
                  </span>
                  <span className="mt-0.5 text-2xl font-bold leading-none tracking-tight text-accent">
                    {selectedCountry.code.toUpperCase()}
                  </span>
                  <span className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-ink-2">
                    {meta.city}
                  </span>
                </div>
              </div>

              {/* Selected Tier Tagline & Perks */}
              <div className="mt-5 rounded-2xl border border-line bg-paper/65 p-4">
                <p className="text-xs font-bold text-ink">{selectedTier.name}</p>
                <p className="mt-1 text-xs leading-relaxed text-ink-2">{selectedTier.tagline}</p>
                <ul className="mt-3.5 space-y-2 text-xs text-ink">
                  {selectedTier.perks.map((perk) => (
                    <li key={perk} className="grid grid-cols-[15px_minmax(0,1fr)] items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 text-accent" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Perforated Boarding-Pass Tear Line with Side Notches */}
            <div className="relative flex items-center" aria-hidden>
              <span className="ma-passport-notch -ml-3 h-6 w-6 rounded-full border border-line-strong" />
              <div className="mx-1 flex-1 border-t border-dashed border-line-strong" />
              <span className="ma-passport-notch -mr-3 h-6 w-6 rounded-full border border-line-strong" />
            </div>

            {/* Bottom Stub: Price + High-Impact Polar CTA */}
            <div className="relative px-6 py-5">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-mute">Contribution</p>
                  <p className="mt-0.5 flex items-baseline gap-1.5">
                    <span className="text-4xl font-bold tracking-tight text-ink">${selectedTier.amountUsd}</span>
                    <span className="font-mono text-xs text-ink-2">{selectedTier.cadence}</span>
                  </p>
                </div>
                <div className="text-right font-mono text-[10px] leading-relaxed text-mute">
                  <p>Polar.sh Checkout</p>
                  <p>Instant Tax Invoice</p>
                </div>
              </div>

              <a
                href={checkoutUrl}
                target="_blank"
                rel="noreferrer"
                className="group mt-4 inline-flex min-h-12 w-full items-center justify-between rounded-xl bg-accent px-5 text-sm font-bold text-white transition-all hover:brightness-110"
              >
                <span>Stamp &amp; Support via Polar</span>
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>

              <div className="mt-3 flex items-center justify-between text-[11px] text-mute">
                <span>Cancel anytime · No vendor lock-in</span>
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink"
                >
                  GitHub Sponsors
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Founding Backers Wall — Honest Open Slots + Live Preview */}
      <div className="ma-reveal rounded-3xl border border-line bg-paper/75 p-6 sm:p-7" style={{ ["--d" as string]: "260ms" }}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">Founding Backers Wall</p>
            <h3 className="mt-1.5 text-xl font-bold text-ink">Claim a Founding Backer spot on AtlasLogo</h3>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-ink-2">
            Company backers are featured right here, in the GitHub README, and inside the package docs — seen by fintech engineers and designers shipping payment UIs.
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* Live Interactive Preview Slot */}
          <div className="relative flex flex-col justify-between rounded-2xl border border-accent/60 bg-accent/[0.06] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-accent">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                Live Preview
              </span>
              <CountryFlag code={selectedCountry.code} className="h-3.5 w-5" />
            </div>
            <div className="my-4">
              <p className="truncate text-base font-bold text-ink">
                {backerName.trim() || "Your Company"}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-ink-2">
                Backing {selectedCountry.name} Pack
              </p>
            </div>
            <a
              href={checkoutUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-accent hover:underline"
            >
              Lock this spot <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          {/* 3 Honest Open Founding Slots */}
          {[
            { num: "01", label: "Founding Company Slot", note: "Homepage + README + fast-track pack" },
            { num: "02", label: "Founding Company Slot", note: "Homepage + README + custom aliases" },
            { num: "03", label: "Founding Company Slot", note: "Homepage + README + Edge API guide" },
          ].map((slot) => (
            <button
              key={slot.num}
              type="button"
              onClick={selectCompanySlot}
              className="group flex flex-col justify-between rounded-2xl border border-dashed border-line-strong bg-sheet/50 p-4 text-left transition-colors hover:border-accent hover:bg-accent/[0.04]"
            >
              <div className="flex items-center justify-between font-mono text-[10px] text-mute">
                <span>SLOT #{slot.num}</span>
                <span className="rounded bg-paper px-1.5 py-0.5 text-ink-2 group-hover:text-accent">OPEN</span>
              </div>
              <div className="my-4">
                <p className="text-sm font-bold text-ink-2 group-hover:text-ink">{slot.label}</p>
                <p className="mt-0.5 text-xs text-mute">{slot.note}</p>
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-ink-2 group-hover:text-accent">
                Select Company Backer <ArrowUpRight className="h-3 w-3" />
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Zero-Cost Ways to Support Strip */}
      <div className="ma-reveal" style={{ ["--d" as string]: "320ms" }}>
        <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.14em] text-mute">
          No budget today? Help AtlasLogo grow in 10 seconds
        </p>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <a
            href={githubUrl}
            target="_blank"
            rel="noreferrer"
            className="group flex items-center justify-between gap-3 rounded-2xl border border-line bg-paper p-4 transition-colors hover:border-line-strong"
          >
            <div className="flex items-center gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-sheet text-ink-2 group-hover:text-accent">
                <Star className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-bold text-ink">Star on GitHub</p>
                <p className="text-xs text-ink-2">Helps fintech devs find the catalog</p>
              </div>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-mute transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" />
          </a>

          <a
            href={`${githubUrl}/issues/new`}
            target="_blank"
            rel="noreferrer"
            className="group flex items-center justify-between gap-3 rounded-2xl border border-line bg-paper p-4 transition-colors hover:border-line-strong"
          >
            <div className="flex items-center gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-sheet text-ink-2 group-hover:text-accent">
                <GitPullRequest className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-bold text-ink">Contribute a Logo or Alias</p>
                <p className="text-xs text-ink-2">Submit an official press-kit SVG or PR</p>
              </div>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-mute transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" />
          </a>

          <button
            type="button"
            onClick={handleCopyShare}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-line bg-paper p-4 text-left transition-colors hover:border-line-strong"
          >
            <div className="flex items-center gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-sheet text-ink-2 group-hover:text-accent">
                {copiedShare ? <Check className="h-4 w-4 text-emerald-500" /> : <Share2 className="h-4 w-4" />}
              </span>
              <div>
                <p className="text-sm font-bold text-ink">
                  {copiedShare ? "Copied share blurb!" : "Share with your team"}
                </p>
                <p className="text-xs text-ink-2">Copy a ready-to-post note for X / Slack</p>
              </div>
            </div>
            <span className="rounded-lg border border-line bg-sheet px-2 py-1 font-mono text-[10px] text-ink-2">
              {copiedShare ? "Done" : "Copy"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

// Boarding-pass dressing per tier: destination code, seat and the colour of the top band.
const PASS: Record<string, [string, string, string]> = {
  "coffee-fuel": ["PACK", "01A", "#c9690c"],
  "community-sponsor": ["WEEK", "02C", "#1d2d50"],
  "fintech-backer": ["PROD", "03F", "#ff4f00"],
};
const PLANE_PATH = "M21 12c0-.8-.7-1.2-1.4-1.2H15L10 3H8l2.6 7.8H5.5L4 8.7H2.5l1 3.3-1 3.3H4l1.5-2.1h5.1L8 21h2l5-7.8h4.6c.7 0 1.4-.4 1.4-1.2z";
const LABEL = "block font-mono text-[9px] tracking-[0.14em] opacity-60";

/** Landing-page version: each tier is a boarding pass whose stub tears off on hover; the vote is a departures board. */
export function SponsorTeaser() {
  const [ref, inView] = useInView<HTMLDivElement>(0.2);
  return (
    <div ref={ref} className={inView ? "in" : ""}>
      <ul className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {sponsorData.tiers.map((t, i) => {
          const [to, seat, band] = PASS[t.id] ?? ["OSS", "00A", "#1d2d50"];
          return (
            <li key={t.id} className="ma-reveal" style={{ ["--d" as string]: `${i * 100}ms` }}>
              <a
                href={envUrl(t.envKey, t.fallbackUrl)}
                target="_blank"
                rel="noreferrer"
                aria-label={`${t.name}: $${t.amountUsd} ${t.cadence}`}
                className="ma-pass group block rounded-xl outline-none"
                style={{ ["--i" as string]: i }}
              >
                <span className="ma-pass-body relative flex text-[#1d2d50] drop-shadow-[0_24px_30px_rgb(0_0_0/0.45)]">
                  <span className="relative min-w-0 flex-1 overflow-hidden rounded-l-xl bg-[#f4f1ea]">
                    <span className="flex h-9 items-center justify-between px-4 font-mono text-[10px] tracking-[0.14em] text-white" style={{ background: band }}>
                      <span>ATLASLOGO AIR</span>
                      <span>{t.badge.toUpperCase()}</span>
                    </span>
                    <span className="flex items-end justify-between px-4 pt-3">
                      <span>
                        <span className={LABEL}>FROM</span>
                        <span className="font-display text-3xl font-bold">OSS</span>
                      </span>
                      <svg viewBox="0 0 24 24" className="mb-2 h-5 w-8 fill-current" aria-hidden>
                        <path d={PLANE_PATH} />
                      </svg>
                      <span className="text-right">
                        <span className={LABEL}>TO</span>
                        <span className="font-display text-3xl font-bold">{to}</span>
                      </span>
                    </span>
                    <span className="block px-4 pt-3">
                      <span className={LABEL}>PASSENGER · CLASS</span>
                      <span className="font-display text-base font-bold">{t.name}</span>
                    </span>
                    <span className="flex gap-5 px-4 pb-4 pt-3">
                      <span>
                        <span className={LABEL}>FARE</span>
                        <span className="font-display text-xl font-bold">
                          ${t.amountUsd}
                          <span className="ml-1 font-mono text-[10px] font-normal">{t.cadence}</span>
                        </span>
                      </span>
                      <span>
                        <span className={LABEL}>GATE</span>
                        <span className="font-display text-xl font-bold">SPN</span>
                      </span>
                    </span>
                    <span className="ma-boarded pointer-events-none absolute right-6 top-1/2 rounded-md border-[3px] border-accent px-3 py-1 font-mono text-base font-bold tracking-[0.12em] text-accent mix-blend-multiply">
                      BOARDED
                    </span>
                  </span>
                  <span className="ma-stub relative flex w-20 shrink-0 flex-col rounded-r-xl border-l-2 border-dashed border-[#1d2d50]/30 bg-[#f4f1ea] p-3 sm:w-24">
                    <span className={LABEL}>SEAT</span>
                    <span className="font-display text-2xl font-bold">{seat}</span>
                    <span className={`${LABEL} mt-2`}>TO</span>
                    <span className="font-display text-lg font-bold">{to}</span>
                    <span className="mt-auto h-10 bg-[repeating-linear-gradient(90deg,#1d2d50_0_2px,transparent_2px_4px,#1d2d50_4px_5px,transparent_5px_8px,#1d2d50_8px_11px,transparent_11px_13px)]" />
                  </span>
                  <span aria-hidden className="absolute -top-2 right-20 h-4 w-4 translate-x-1/2 rounded-full bg-sheet sm:right-24" />
                  <span aria-hidden className="absolute -bottom-2 right-20 h-4 w-4 translate-x-1/2 rounded-full bg-sheet sm:right-24" />
                </span>
                <span className="mt-4 flex items-start justify-between gap-3 text-sm leading-relaxed text-ink-2">
                  {t.tagline}
                  <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-mute transition-colors group-hover:text-accent" />
                </span>
              </a>
            </li>
          );
        })}
      </ul>
      <Link
        href="/sponsor"
        className="group mt-8 block rounded-xl border border-white/10 bg-[#0a0a0c] p-4 [--chh:26px] [--cw:16px] sm:p-6 sm:[--chh:30px] sm:[--cw:20px]"
      >
        <span className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] tracking-[0.14em] text-[#8b8c92]">
          <span>NEXT DESTINATION · VOTE FOR THE NEXT COUNTRY PACK</span>
          <span className="inline-flex items-center gap-1 text-[#f4f4f1] group-hover:text-accent">
            Open the sponsor page <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
        </span>
        {sponsorData.nextCountriesVote.map((c, i) => (
          <span key={c.code} className="mt-2 flex items-center gap-3 sm:gap-6">
            <Flap text={c.code} width={2} delay={i * 120} tone="text-accent" />
            <Flap text={c.name} width={12} delay={i * 120 + 100} />
            <span className="hidden animate-pulse font-mono text-xs tracking-[0.14em] text-accent sm:inline">VOTING</span>
          </span>
        ))}
      </Link>
    </div>
  );
}
