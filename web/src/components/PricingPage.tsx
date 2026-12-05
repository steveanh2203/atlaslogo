// /pricing: what stays free, and the two paid products (Pro icon packs, hosted Match API) that one Polar license key unlocks.
// Nothing is on sale yet, so every plan shows "set at launch" and points to the notify link instead of a checkout.
import { useEffect } from "react";
import { ArrowRight, ArrowUpRight, Bell, Check, KeyRound } from "lucide-react";
import pricing from "../generated/pricing.json";
import { allItems, envUrl } from "../lib/catalog";
import { Link } from "../lib/route";
import { LogoMark } from "./LogoMark";

type Plan = (typeof pricing.products)[number]["plans"][number] & { featured?: boolean };

const notifyUrl = envUrl(pricing.notify.envKey, pricing.notify.fallbackUrl);
const logoCount = allItems.filter((i) => i.kind === "bank" || i.kind === "merchant" || i.kind === "network").length;
// A spread of real marks: a few from each country so the free wall isn't all one pack.
const WALL = ["us", "gb", "fr", "de", "jp", "global"].flatMap((c) => allItems.filter((i) => i.country === c && i.kind === "merchant").slice(0, 2));

function NotifyButton({ label = "Notify me", wide = false }: { label?: string; wide?: boolean }) {
  return (
    <a
      href={notifyUrl}
      target="_blank"
      rel="noreferrer"
      className={`group inline-flex min-h-11 items-center justify-center gap-2 bg-ink px-4 text-sm font-bold text-paper transition-colors hover:bg-accent hover:text-white ${wide ? "w-full" : ""}`}
    >
      <Bell className="h-4 w-4" />
      {label}
    </a>
  );
}

function PlanCard({ plan, unit }: { plan: Plan; unit: string }) {
  const price = plan.price === 0 ? "$0" : plan.price == null ? "Set at launch" : `$${plan.price}`;
  return (
    <li className={`relative flex flex-col rounded-2xl border bg-paper p-5 ${plan.featured ? "border-accent shadow-[0_0_0_1px_var(--color-accent)]" : "border-line"}`}>
      {plan.featured && (
        <span className="absolute -top-2.5 left-5 bg-accent px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white">Recommended</span>
      )}
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-mute">{plan.name}</p>
      <p className="mt-3 flex items-baseline gap-1.5">
        <span className={`font-bold tracking-tight text-ink ${plan.price == null ? "text-2xl" : "text-4xl"}`}>{price}</span>
        {plan.price != null && <span className="font-mono text-xs text-ink-2">{plan.cadence}</span>}
      </p>
      {plan.price == null && <p className="mt-1 font-mono text-[11px] text-mute">{plan.cadence === "one-time" ? "One-time payment" : "Monthly"}</p>}
      <p className="mt-3 text-sm leading-relaxed text-ink-2">{plan.for}</p>
      <ul className="mt-4 flex-1 space-y-2 text-sm text-ink">
        {plan.includes.map((x) => (
          <li key={x} className="grid grid-cols-[16px_minmax(0,1fr)] gap-2">
            <Check className="mt-0.5 h-4 w-4 text-accent" />
            {x}
          </li>
        ))}
      </ul>
      {/* The thing you actually receive: one key. */}
      <p className="mt-5 flex items-center gap-2 rounded-md border border-dashed border-line-strong px-3 py-2 font-mono text-[11px] text-ink-2" aria-label={`You receive one ${unit}`}>
        <KeyRound className="h-3.5 w-3.5 shrink-0 text-accent" />
        ATLS-{plan.id.slice(0, 4).toUpperCase()}-••••-••••
      </p>
      <div className="mt-3">
        <NotifyButton label="Notify me at launch" wide />
      </div>
    </li>
  );
}

export function PricingPage() {
  useEffect(() => {
    const prev = document.title;
    document.title = "Pricing · AtlasLogo";
    return () => {
      document.title = prev;
    };
  }, []);

  return (
    <main className="border-b border-line">
      <div className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6 sm:py-20">
        <header className="max-w-3xl">
          <p className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-[0.16em] text-accent">
            Pricing
            <span className="border border-line-strong px-2 py-0.5 text-[10px] text-ink-2">Coming soon</span>
          </p>
          <h1 className="mt-3 text-[clamp(36px,5vw,64px)] font-bold leading-[0.98] tracking-[-0.04em]">The logos are free. Pay only for a key.</h1>
          <p className="mt-4 text-base leading-relaxed text-ink-2">
            Logos, the statement matcher, SDKs and artwork stay MIT forever. Two products are coming on top of them, and one license key from
            Polar unlocks whichever your plan covers. Prices are set at launch.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <NotifyButton />
            <Link href="/logos" className="inline-flex min-h-11 items-center gap-2 border border-line-strong px-4 text-sm font-bold text-ink hover:border-ink">
              Browse free logos <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </header>

        {/* Free forever: the logos stay the hero, even on the pricing page. */}
        <section aria-labelledby="free-title" className="mt-14 grid grid-cols-1 gap-6 rounded-2xl border border-line bg-sheet p-5 sm:p-7 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-mute">$0 · MIT · forever</p>
            <h2 id="free-title" className="mt-2 text-2xl font-bold">Free, and staying free</h2>
            <ul className="mt-4 space-y-2 text-sm text-ink">
              {pricing.free.map((x) => (
                <li key={x} className="grid grid-cols-[16px_minmax(0,1fr)] gap-2">
                  <Check className="mt-0.5 h-4 w-4 text-accent" />
                  {x}
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-7">
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4" aria-label="A sample of the free logos">
              {WALL.map((m) => (
                <li key={m.key} className="flex h-16 items-center justify-center rounded-lg bg-plate sm:h-20">
                  <LogoMark item={m} className="h-10 w-10" />
                </li>
              ))}
            </ul>
            <Link href="/logos" className="group mt-3 inline-flex min-h-9 items-center gap-1.5 text-sm font-bold hover:text-accent">
              All {logoCount} logos, no key needed <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </section>

        {pricing.products.map((p) => (
          <section key={p.id} id={p.id} aria-labelledby={`${p.id}-title`} className="mt-16">
            <span className="block h-px bg-ink" />
            <div className="grid grid-cols-1 gap-3 pt-6 md:grid-cols-12">
              <div className="md:col-span-6">
                <p className="font-mono text-xs uppercase tracking-[0.12em] text-accent">{p.eyebrow}</p>
                <h2 id={`${p.id}-title`} className="mt-2 text-[clamp(28px,3.4vw,44px)] font-bold">{p.name}</h2>
              </div>
              <p className="text-base leading-relaxed text-ink-2 md:col-span-6 md:pt-6">{p.intro}</p>
            </div>
            <ul className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
              {p.plans.map((plan) => (
                <PlanCard key={plan.id} plan={plan} unit={p.id === "match-api" ? "API key" : "license key"} />
              ))}
            </ul>
          </section>
        ))}

        <section aria-labelledby="key-title" className="mt-16">
          <span className="block h-px bg-ink" />
          <h2 id="key-title" className="pt-6 text-2xl font-bold">How a license key works</h2>
          <ol className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            {pricing.keySteps.map((s, i) => (
              <li key={s.title} className="rounded-2xl border border-line bg-paper p-5">
                <span className="font-mono text-xs text-accent">0{i + 1}</span>
                <p className="mt-2 font-bold text-ink">{s.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-ink-2">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="pricing-faq" className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-12">
          <div className="md:col-span-4">
            <span className="block h-px bg-ink" />
            <h2 id="pricing-faq" className="pt-6 text-2xl font-bold">Questions</h2>
          </div>
          <div className="divide-y divide-line border-y border-line md:col-span-8">
            {pricing.faq.map((f) => (
              <details key={f.q} className="group py-4">
                <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-4 font-bold text-ink">
                  {f.q}
                  <span className="font-mono text-accent transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-ink-2">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <Link href="/sponsor" className="group mt-16 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-sheet p-5 sm:p-6">
          <span>
            <span className="block font-mono text-[11px] uppercase tracking-[0.14em] text-mute">Not buying, just backing?</span>
            <span className="mt-1 block text-lg font-bold">Sponsor AtlasLogo, or give any amount</span>
          </span>
          <ArrowUpRight className="h-5 w-5 text-mute transition-colors group-hover:text-accent" />
        </Link>
      </div>
    </main>
  );
}
