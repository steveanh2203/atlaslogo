// /sponsor and the landing teaser: ways to back AtlasLogo (sponsor card, Pro packs, any amount), modelled as payment cards.
// Only options marked "live" in extra/sponsor/tiers.json show; the sponsor card and Pro packs reappear when their status flips.
import { useState, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Bell, Check, GitPullRequest, Share2, Star, Wrench } from "lucide-react";
import sponsorData from "../generated/sponsor.json";
import pricing from "../generated/pricing.json";
import { allItems, envUrl } from "../lib/catalog";
import { useInView } from "../lib/motion";
import { Link } from "../lib/route";
import { CountryFlag } from "./CountryFlag";
import { LogoMark } from "./LogoMark";

type Option = (typeof sponsorData.options)[number] & { envKey?: string; fallbackUrl?: string; href?: string };

const notifyUrl = envUrl(pricing.notify.envKey, pricing.notify.fallbackUrl);
const donate = sponsorData.options.find((o) => o.id === "any-amount") as Option | undefined;
const donateUrl = donate?.envKey ? envUrl(donate.envKey, donate.fallbackUrl ?? "") : notifyUrl;
const LIVE = (sponsorData.options as Option[]).filter((o) => o.status === "live");
const cardLive = LIVE.some((o) => o.id === "sponsor-card");
export const pricingLive = pricing.status === "live";

/** Where an option's card leads: an in-page anchor, another page, or Polar checkout. */
function optionHref(o: Option) {
  if (o.envKey) return envUrl(o.envKey, o.fallbackUrl ?? "");
  return o.href ?? "/sponsor";
}

function OptionLink({ o, className, children, label }: { o: Option; className: string; children: ReactNode; label?: string }) {
  const href = optionHref(o);
  if (href.startsWith("http")) {
    return (
      <a href={href} target="_blank" rel="noreferrer" aria-label={label} className={className}>
        {children}
      </a>
    );
  }
  if (href.startsWith("#")) {
    return (
      <a href={href} aria-label={label} className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} aria-label={label} className={className}>
      {children}
    </Link>
  );
}

// Bank-card dressing per option: the card's two gradient stops.
const CARD: Record<string, [string, string]> = {
  "sponsor-card": ["#24376b", "#0b1226"],
  "pro-packs": ["#ff4f00", "#9c2a00"],
  "any-amount": ["#c9690c", "#6e3405"],
};
const LABEL = "block font-mono text-[9px] tracking-[0.14em] opacity-70";

function PaymentCard({ o, i }: { o: Option; i: number }) {
  const [from, to] = CARD[o.id] ?? ["#24376b", "#0b1226"];
  return (
    <span
      className="relative flex aspect-[1.586] flex-col justify-between overflow-hidden rounded-2xl p-5 text-white shadow-[0_24px_40px_-20px_rgb(0_0_0/0.8)] transition-transform duration-500 group-hover:-translate-y-2 group-hover:-rotate-1"
      style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
    >
      {/* A light sweep crosses the card on hover. */}
      <span aria-hidden className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
      <span className="flex items-start justify-between">
        <span className="font-display text-lg font-bold tracking-tight">AtlasLogo</span>
        <span className="font-mono text-[10px] tracking-[0.14em]">{o.status === "soon" ? "COMING SOON" : "OPEN NOW"}</span>
      </span>
      <span aria-hidden className="h-8 w-11 rounded-md bg-gradient-to-br from-[#f3d38a] to-[#b8893a] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.15)]" />
      <span aria-hidden className="font-mono text-base tracking-[0.2em] sm:text-lg">•••• •••• •••• 000{i + 1}</span>
      <span className="flex items-end justify-between gap-3">
        <span className="min-w-0">
          <span className={LABEL}>{o.audience.toUpperCase()}</span>
          <span className="block truncate text-sm font-bold">{o.name}</span>
        </span>
        <span className="shrink-0 text-right">
          <span className={LABEL}>PRICE</span>
          <span className="block text-sm font-bold">{o.priceLabel}</span>
        </span>
      </span>
    </span>
  );
}

function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2 text-sm text-ink">
      {items.map((x) => (
        <li key={x} className="grid grid-cols-[16px_minmax(0,1fr)] gap-2">
          <Check className="mt-0.5 h-4 w-4 text-accent" />
          {x}
        </li>
      ))}
    </ul>
  );
}

// The card as it will appear: first in the grid, the same size as the logos around it.
const PREVIEW = allItems.filter((i) => i.kind === "merchant").slice(0, 5);

const SHARE_COPY =
  "AtlasLogo: an open-source library of bank, card network and merchant logos, plus a card-statement matcher (JS, Python, CLI, shadcn). Free and MIT.";

export function SponsorSection({ githubUrl }: { githubUrl: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    try {
      await navigator.clipboard.writeText(SHARE_COPY);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };
  const card = sponsorData.sponsorCard;

  return (
    <div className="space-y-16">
      {/* One way in per kind of backer, once there is more than one to choose from. */}
      {LIVE.length > 1 && (
      <ul className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {LIVE.map((o, i) => (
          <li key={o.id}>
            <OptionLink o={o} label={`${o.name}: ${o.priceLabel}`} className="group block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-paper">
              <PaymentCard o={o} i={i} />
              <span className="mt-4 flex items-start justify-between gap-3 text-sm leading-relaxed text-ink-2">
                {o.summary}
                <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-mute transition-colors group-hover:text-accent" />
              </span>
            </OptionLink>
          </li>
        ))}
      </ul>
      )}

      {/* Sponsor card */}
      {cardLive && (
      <section id="sponsor-card" aria-labelledby="sponsor-card-title" className="scroll-mt-20">
        <span className="block h-px bg-ink" />
        <div className="grid grid-cols-1 gap-8 pt-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-accent">For companies · coming soon</p>
            <h2 id="sponsor-card-title" className="mt-2 text-[clamp(28px,3.4vw,44px)] font-bold">One card, where people pick logos</h2>
            <ul className="mt-6 grid grid-cols-3 gap-2" aria-label="How the sponsor card sits in the logo grid">
              <li className="flex h-24 flex-col justify-between rounded-lg border-2 border-dashed border-accent bg-accent/[0.06] p-2.5">
                <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-accent">Sponsor</span>
                <span>
                  <span className="block text-sm font-bold leading-tight text-ink">Your product</span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-ink-2">One line about it, and a link</span>
                </span>
              </li>
              {PREVIEW.map((m) => (
                <li key={m.key} className="flex h-24 items-center justify-center rounded-lg bg-plate">
                  <LogoMark item={m} className="h-10 w-10" />
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-mute">Your card comes first in the grid, the same size as every logo, its label always on.</p>
          </div>
          <div className="space-y-6 lg:col-span-6">
            <div>
              <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-mute">Where it shows</p>
              <CheckList items={card.placement} />
            </div>
            <div>
              <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-mute">What you get · {card.slots} cards at a time</p>
              <CheckList items={card.includes} />
            </div>
            <p className="border-l-2 border-accent pl-3 text-sm leading-relaxed text-ink-2">{card.opensWhen}</p>
            <a href={notifyUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 bg-ink px-4 text-sm font-bold text-paper transition-colors hover:bg-accent hover:text-white">
              <Bell className="h-4 w-4" /> Notify me when booking opens
            </a>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-line bg-paper p-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-mute">In kind</p>
            <p className="mt-2 text-sm leading-relaxed text-ink">{sponsorData.inKind}</p>
            <a href={`${githubUrl}/issues/new`} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-9 items-center gap-1.5 text-sm font-bold hover:text-accent">
              Offer support on GitHub <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
          <div className="rounded-2xl border border-line bg-paper p-5">
            <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-mute">House rules</p>
            <CheckList items={sponsorData.houseRules} />
          </div>
        </div>
      </section>
      )}

      {/* Any amount */}
      <section id="any-amount" aria-labelledby="any-amount-title" className="scroll-mt-20">
        <span className="block h-px bg-ink" />
        <div className="grid grid-cols-1 gap-8 pt-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-accent">For anyone · open now</p>
            <h2 id="any-amount-title" className="mt-2 text-[clamp(28px,3.4vw,44px)] font-bold">{cardLive ? "Or just give any amount" : "Give any amount"}</h2>
            <p className="mt-3 text-base leading-relaxed text-ink-2">Once or monthly, by card through Polar. Pick the amount on the next page.</p>
            <ul className="mt-6 divide-y divide-line border-y border-line">
              {sponsorData.anyAmount.map((a) => (
                <li key={a.usd}>
                  <a href={donateUrl} target="_blank" rel="noreferrer" className="group flex min-h-14 items-center justify-between gap-4 py-3">
                    <span className="flex items-baseline gap-3">
                      <span className="w-14 font-mono text-lg font-bold text-ink">${a.usd}</span>
                      <span className="text-sm text-ink-2">{a.label}</span>
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-mute transition-colors group-hover:text-accent" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-6">
            <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-mute">Where the money goes</p>
            <CheckList items={sponsorData.fundsGoTo} />
            {pricingLive && (
            <Link href="/pricing" className="group mt-6 flex items-center justify-between gap-4 rounded-2xl border border-line bg-sheet p-5">
              <span>
                <span className="block font-mono text-[11px] uppercase tracking-[0.14em] text-mute">Rather get something back?</span>
                <span className="mt-1 block font-bold">Pro icon packs and the hosted Match API</span>
              </span>
              <ArrowRight className="h-5 w-5 shrink-0 text-mute transition-colors group-hover:text-accent" />
            </Link>
            )}
          </div>
        </div>
      </section>

      {/* Free help */}
      <section aria-labelledby="free-help-title">
        <span className="block h-px bg-ink" />
        <h2 id="free-help-title" className="pt-6 text-2xl font-bold">No money needed</h2>
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { href: githubUrl, Icon: Star, title: "Star it", body: "Stars are how other developers find AtlasLogo." },
            { href: `${githubUrl}/issues/new?template=add-logo.yml`, Icon: GitPullRequest, title: "Ask for a logo", body: "Request a brand, or 👍 the requests you need too." },
            { href: `${githubUrl}/blob/main/CONTRIBUTING.md`, Icon: Wrench, title: "Fix something", body: "A wrong colour, an old logo, a new statement alias." },
          ].map(({ href, Icon, title, body }) => (
            <a key={title} href={href} target="_blank" rel="noreferrer" className="group flex items-start gap-3 rounded-2xl border border-line bg-paper p-4 hover:border-line-strong">
              <Icon className="mt-0.5 h-4 w-4 shrink-0 text-ink-2 group-hover:text-accent" />
              <span>
                <span className="block text-sm font-bold text-ink">{title}</span>
                <span className="block text-xs leading-relaxed text-ink-2">{body}</span>
              </span>
            </a>
          ))}
          <button type="button" onClick={share} className="group flex items-start gap-3 rounded-2xl border border-line bg-paper p-4 text-left hover:border-line-strong">
            {copied ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> : <Share2 className="mt-0.5 h-4 w-4 shrink-0 text-ink-2 group-hover:text-accent" />}
            <span>
              <span className="block text-sm font-bold text-ink">{copied ? "Copied" : "Share it"}</span>
              <span className="block text-xs leading-relaxed text-ink-2">Copy a one-line note for anyone building a payment app.</span>
            </span>
          </button>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-2 font-mono text-[11px] text-mute">
          Next country pack, by request:
          {sponsorData.nextCountriesVote.map((c) => (
            <a
              key={c.code}
              href={`${githubUrl}/issues?q=${encodeURIComponent(`is:issue ${c.name}`)}`}
              target="_blank"
              rel="noreferrer"
              title={c.highlights}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-dashed border-line-strong px-2.5 text-ink-2 hover:border-accent hover:text-ink"
            >
              <CountryFlag code={c.code} className="h-3 w-[18px]" />
              {c.name}
            </a>
          ))}
        </div>
      </section>

      <p className="border-t border-line pt-6 text-xs leading-relaxed text-mute">
        Sponsoring or giving buys no rights to any bank or brand logo here; those stay trademarks of their owners (
        <a href={`${githubUrl}/blob/main/TRADEMARKS.md`} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">
          TRADEMARKS.md
        </a>
        ). Everything that is free stays free for everyone.
      </p>
    </div>
  );
}

/** Landing-page version: the live options as payment cards, then the next-pack strip. */
export function SponsorTeaser() {
  const [ref, inView] = useInView<HTMLDivElement>(0.2);
  return (
    <div ref={ref} className={inView ? "in" : ""}>
      <ul className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {LIVE.map((o, i) => (
          <li key={o.id} className="ma-reveal" style={{ ["--d" as string]: `${i * 100}ms` }}>
            <OptionLink
              o={o.href?.startsWith("#") ? { ...o, href: `/sponsor${o.href}` } : o}
              label={`${o.name}: ${o.priceLabel}`}
              className="group block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-paper"
            >
              <PaymentCard o={o} i={i} />
              <span className="mt-4 flex items-start justify-between gap-3 text-sm leading-relaxed text-ink-2">
                {o.summary}
                <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-mute transition-colors group-hover:text-accent" />
              </span>
            </OptionLink>
          </li>
        ))}
        {/* A lone card gets the reason to give beside it instead of empty columns. */}
        {LIVE.length === 1 && (
          <li className="ma-reveal md:col-span-2 md:pl-6" style={{ ["--d" as string]: "100ms" }}>
            <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.14em] text-mute">Where the money goes</p>
            <CheckList items={sponsorData.fundsGoTo} />
          </li>
        )}
      </ul>
      <Link href="/sponsor" className="group mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-sheet p-4 sm:p-5">
        <span>
          <span className="block font-mono text-[10px] tracking-[0.14em] text-mute">NEXT COUNTRY PACKS</span>
          <span className="mt-2 flex flex-wrap gap-2">
            {sponsorData.nextCountriesVote.map((c) => (
              <span key={c.code} className="inline-flex min-h-9 items-center gap-2 rounded-md border border-line px-3 text-sm font-bold">
                <CountryFlag code={c.code} className="h-3.5 w-5" />
                {c.name}
              </span>
            ))}
          </span>
        </span>
        <span className="inline-flex items-center gap-1 text-sm font-bold group-hover:text-accent">
          Open the sponsor page <ArrowUpRight className="h-4 w-4" />
        </span>
      </Link>
    </div>
  );
}
