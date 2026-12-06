import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Menu, Moon, Sun, X } from "lucide-react";
import sponsorData from "./generated/sponsor.json";
import { data } from "./lib/matcher";
import { allItems, type UnifiedItem } from "./lib/catalog";
import { useInView } from "./lib/motion";
import { Hero } from "./components/Hero";
import { Stats } from "./components/Marquee";
import { CountryIndex } from "./components/CountryIndex";
import { PackWall } from "./components/PackWall";
import { Passport } from "./components/Passport";
import { DocsPage } from "./components/DocsPage";
import { LogosPage } from "./components/LogosPage";
import { SponsorSection, SponsorTeaser, pricingLive } from "./components/SponsorSection";
import { PricingPage } from "./components/PricingPage";
import { BrandLogo } from "./components/BrandLogo";
import { Link, useLocation } from "./lib/route";
import { LogoDialog } from "./components/LogoDialog";
import { Matcher } from "./components/Matcher";
import { UseCases } from "./components/UseCases";
import { CategoryGrid, Faq, FinalCta, LibraryShowcase, OpenSource, Wordmark } from "./components/Features";
import { GitHubMark, GitHubStar } from "./components/GitHubStar";

const GITHUB_URL =
  (import.meta.env as Record<string, string | undefined>).VITE_GITHUB_URL || "https://github.com/steveanh2203/atlaslogo";

const count = (kind: UnifiedItem["kind"]) => allItems.filter((i) => i.kind === kind).length;
const STATS: Array<[number, string]> = [
  [count("bank"), "Banks"],
  [count("merchant"), "Merchants"],
  [count("network"), "Networks & wallets"],
  [count("category"), "Category icons"],
  [count("atlas"), "City artworks"],
  [data.countries.length, "Country packs"],
];

// Pricing joins the menu once something is on sale (extra/pricing.json status "live").
const NAV = (
  [
    ["/logos", "Logos"],
    ["/docs", "Docs"],
    ["/#matcher", "Matcher"],
    ["/#icons", "Icons"],
    ["/#artwork", "Artwork"],
    ...(pricingLive ? ([["/pricing", "Pricing"]] as const) : []),
    ["/#sponsor", "Sponsor"],
  ] as const
).map(([href, label], i) => [href, String(i + 1).padStart(2, "0"), label] as const);

/** Section header: a rule that draws in, then the title and intro rise. */
function Section({ id, eyebrow, title, intro, children, dark = false }: { id: string; eyebrow: string; title: string; intro: ReactNode; children: ReactNode; dark?: boolean }) {
  const [ref, inView] = useInView<HTMLDivElement>(0.25);
  return (
    <section id={id} className={dark ? "border-y border-line bg-sheet" : ""}>
      <div className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6 sm:py-24">
        <div ref={ref} className={`relative ${inView ? "in" : ""}`}>
          <span className="ma-rule block h-px bg-ink" />
          <p className="ma-reveal pt-6 font-mono text-xs uppercase tracking-[0.12em] text-accent">{eyebrow}</p>
          <div className="grid grid-cols-1 gap-4 pt-3 md:grid-cols-12">
            <h2 className="ma-reveal text-[clamp(32px,4.4vw,60px)] font-bold md:col-span-7">{title}</h2>
            <div className="ma-reveal text-base leading-relaxed text-ink-2 md:col-span-5 md:pt-2" style={{ ["--d" as string]: "120ms" }}>
              {intro}
            </div>
          </div>
        </div>
        <div className="mt-12">{children}</div>
      </div>
    </section>
  );
}

function SponsorPage() {
  useEffect(() => {
    const prev = document.title;
    document.title = "Sponsor · AtlasLogo";
    return () => {
      document.title = prev;
    };
  }, []);
  return (
    <main className="border-b border-line bg-sheet">
      <div className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6 sm:py-20">
        <div className="mb-10 max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent">Sponsor · Support</p>
          <h1 className="mt-3 text-[clamp(36px,5vw,64px)] font-bold leading-[0.98] tracking-[-0.04em]">
            Keep the payment logo library free.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-ink-2">
            AtlasLogo is free, has no ads and sets no cookies. Gifts of any size keep it that way, and pay for the next country pack.
          </p>
        </div>
        <SponsorSection githubUrl={GITHUB_URL} />
      </div>
    </main>
  );
}

// Keep in step with PAGES in worker/index.js, which sends a 404 status for every other path.
const PAGES = ["/", "/logos", "/docs", "/sponsor", "/pricing"];

/** Any path the app doesn't know: a declined card, with the way back to the logos. */
function NotFound() {
  useEffect(() => {
    const prev = document.title;
    document.title = "Page not found · AtlasLogo";
    return () => {
      document.title = prev;
    };
  }, []);
  return (
    <main className="border-b border-line">
      <div className="mx-auto max-w-[1240px] px-4 py-24 sm:px-6 sm:py-32">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent">404 · Card declined</p>
        <h1 className="mt-3 max-w-[14em] text-[clamp(36px,5vw,64px)] font-bold leading-[0.98] tracking-[-0.04em]">This page didn't go through.</h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-2">The link may be old or mistyped. Every logo is still in the library.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/logos" className="inline-flex min-h-11 items-center bg-ink px-4 text-sm font-bold text-paper transition-colors hover:bg-accent hover:text-white">
            Browse the logos
          </Link>
          <Link href="/" className="inline-flex min-h-11 items-center border border-line-strong px-4 text-sm font-bold text-ink hover:border-ink">
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function App() {
  const [selected, setSelected] = useState<UnifiedItem | null>(null);
  const closeDialog = useCallback(() => setSelected(null), []);
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    if (typeof document !== "undefined" && document.documentElement.dataset.theme === "light") return "light";
    return "dark";
  });
  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"));

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("atlaslogo-theme", theme);
    } catch {}
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "light" ? "#ffffff" : "#111215");
  }, [theme]);

  const loc = useLocation();
  const onLogos = loc.path === "/logos";
  const onDocs = loc.path === "/docs";
  const onSponsor = loc.path === "/sponsor";
  const onPricing = loc.path === "/pricing";
  const notFound = !PAGES.includes(loc.path.replace(/\/+$/, "") || "/");
  const [menuOpen, setMenuOpen] = useState(false);

  // Page changes start at the top, or at the section a /#hash link names.
  useEffect(() => {
    if (!loc.hash) {
      window.scrollTo(0, 0);
      return;
    }
    requestAnimationFrame(() => document.getElementById(loc.hash.slice(1))?.scrollIntoView());
  }, [loc.path, loc.hash]);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur">
        <div className={`mx-auto flex h-14 items-center justify-between gap-4 px-4 sm:px-6 ${onLogos ? "max-w-[1680px]" : onDocs ? "max-w-[1400px]" : "max-w-[1240px]"}`}>
          <Link href="/" className="group flex items-center gap-2.5 text-lg font-bold tracking-tight">
            <BrandLogo className="h-7 w-7 transition-transform duration-300 group-hover:scale-105" />
            AtlasLogo
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-ink-2 xl:flex">
            {NAV.map(([href, n, label]) => {
              const here = href === loc.path || (href === "/#sponsor" && onSponsor);
              return (
                <Link key={href} href={href} aria-current={here ? "page" : undefined} className={`group flex items-baseline gap-1.5 hover:text-ink ${here ? "text-ink" : ""}`}>
                  <span className={`font-mono text-[10px] transition-colors group-hover:text-accent ${here ? "text-accent" : "text-mute"}`}>{n}</span>
                  {label}
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              className="inline-flex min-h-9 items-center gap-1.5 border border-line-strong px-2.5 text-xs font-bold text-ink transition-colors hover:border-ink"
            >
              {theme === "dark" ? <Sun className="h-4 w-4 text-accent" /> : <Moon className="h-4 w-4 text-accent" />}
              <span className="hidden sm:inline">{theme === "dark" ? "Light" : "Dark"}</span>
            </button>
            <span className="hidden sm:inline-flex">
              <GitHubStar href={GITHUB_URL} />
            </span>
            {!onLogos && (
              <Link href="/logos" className="inline-flex min-h-9 shrink-0 items-center whitespace-nowrap bg-ink px-3 text-sm sm:px-4 font-bold text-paper transition-colors hover:bg-accent hover:text-white">
                Browse logos
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              className="inline-flex h-9 w-9 items-center justify-center border border-line-strong text-ink transition-colors hover:border-ink xl:hidden"
            >
              {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav id="mobile-nav" onClick={() => setMenuOpen(false)} className="border-t border-line px-4 pb-4 sm:px-6 xl:hidden">
            {NAV.map(([href, n, label]) => {
              const here = href === loc.path || (href === "/#sponsor" && onSponsor);
              return (
                <Link key={href} href={href} aria-current={here ? "page" : undefined} className="flex min-h-12 items-baseline gap-3 border-b border-line py-3 text-lg font-bold">
                  <span className={`font-mono text-xs ${here ? "text-accent" : "text-mute"}`}>{n}</span>
                  {label}
                </Link>
              );
            })}
            <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="mt-4 inline-flex min-h-10 items-center gap-2 text-sm font-bold text-ink-2 hover:text-ink sm:hidden">
              <GitHubMark className="h-4 w-4" /> Star on GitHub
            </a>
          </nav>
        )}
      </header>

      {onLogos ? (
        <LogosPage />
      ) : onDocs ? (
        <DocsPage />
      ) : onSponsor ? (
        <SponsorPage />
      ) : onPricing ? (
        <PricingPage />
      ) : notFound ? (
        <NotFound />
      ) : (
      <>
      <main id="top">
        <Hero />
        <Stats stats={STATS} />

        <Section
          id="library"
          eyebrow="01 · The library"
          title="Find any mark. Take it in the format you need."
          intro="Every logo opens a download panel built for designers: preview backgrounds, colour or mono, SVG and PNG at any size, brand colours one click away."
        >
          <LibraryShowcase onOpen={setSelected} />
        </Section>

        <Section
          id="packs"
          eyebrow="02 · Country packs"
          title="Organised the way people actually bank."
          intro="Each country pack brings its banks, local merchants and how they print on card statements. Flip through a pack to see the marks it ships, or pick a country to open the library already filtered."
        >
          <PackWall />
          <CountryIndex />
        </Section>

        <Section
          id="matcher"
          eyebrow="03 · Statement matcher"
          title="Turn cryptic card lines into real merchants."
          intro="Processor prefixes like SQ *, PAYPAL * and CRV* are stripped, the alias is matched, then brand, category and MCC are attached. Offline, identical in JavaScript and Python. Try your own line."
        >
          <Matcher />
        </Section>

        <Section
          id="icons"
          eyebrow="04 · Category icons"
          title={`${count("category")} spend categories, drawn for you.`}
          intro="Every card payment carries a 4-digit merchant category code (ISO 18245). Type one and its MIT icon lights up, so a merchant with no logo still gets a clean mark. Click any key to see every brand in that industry."
        >
          <CategoryGrid />
        </Section>

        <Section
          id="artwork"
          eyebrow="05 · City artwork"
          title="Collect the cities."
          intro="One original seal for each country pack, drawn from scratch in three styles: passport seal, offset duotone and single line. MIT licensed, free for commercial work. Click a stamp to download it."
        >
          <Passport onOpen={setSelected} />
        </Section>

        <Section id="use" eyebrow="06 · Use it your way" title="Built for designers, developers and agents." intro="One catalog, compiled for whoever needs it: a designer with a deadline, a team shipping an app, or a coding agent.">
          <UseCases />
        </Section>

        <Section id="open" eyebrow="07 · Open by default" title="Nothing to sign up for. Nothing phoning home." intro="AtlasLogo is a library, not a service. Install it, vendor it or fork it.">
          <OpenSource theme={theme} githubUrl={GITHUB_URL} />
        </Section>

        <Section id="faq" eyebrow="08 · FAQ" title="Questions, answered." intro={<>Still unsure? <a href={`${GITHUB_URL}/issues`} target="_blank" rel="noreferrer" className="font-bold text-ink underline decoration-accent underline-offset-4">Ask on GitHub</a>.</>}>
          <Faq />
        </Section>

        <Section id="sponsor" eyebrow="09 · Sponsor" title="Free forever. Funded by the people who use it." intro={sponsorData.philosophy} dark>
          <SponsorTeaser />
        </Section>

        <FinalCta />
      </main>

      <footer className="overflow-hidden border-t border-line">
        <div className="mx-auto grid max-w-[1240px] grid-cols-1 gap-6 px-4 py-10 text-sm text-ink-2 sm:px-6 md:grid-cols-12">
          <div className="md:col-span-7">
            <p className="max-w-[46em]">
              Code, statement matcher, category icons and city artwork are MIT licensed. Bank, network and merchant marks belong to their
              owners and are listed to identify them; brand owners can request changes or removal on GitHub.
            </p>
          </div>
          <nav className="flex flex-wrap gap-x-6 gap-y-2 md:col-span-5 md:justify-end">
            <Link href="/docs" className="hover:text-ink">Docs</Link>
            {pricingLive && <Link href="/pricing" className="hover:text-ink">Pricing</Link>}
            <Link href="/sponsor" className="hover:text-ink">Sponsor</Link>
            <a href="/r/registry.json" className="hover:text-ink">shadcn registry</a>
            <a href="/api/health" className="hover:text-ink">Edge API</a>
            <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="hover:text-ink">GitHub</a>
          </nav>
        </div>
        <Wordmark />
      </footer>

      {selected && <LogoDialog item={selected} onClose={closeDialog} />}
      </>
      )}
    </div>
  );
}
